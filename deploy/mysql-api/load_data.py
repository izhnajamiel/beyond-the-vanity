"""Load the committed public CSCP exports through a dedicated RDS operator session."""

from __future__ import annotations

import argparse
import csv
import getpass
import re
import ssl
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

TARGET_SCHEMA = "2026_3dsa_5_beyondthevanity"
DDL_PATH = "database/schema/beyond_the_vanity_schema_portable.sql"
EXPORT_PATH = "data/database_exports"
LOAD_LOCK = f"{TARGET_SCHEMA}:initial-source-load"
CAS_EMPTY_STRING = ("cas_identifiers", "cas_number")


@dataclass(frozen=True)
class Source:
    table: str
    file: str
    count: int
    fields: str
    optional: str = ""
    foreign_keys: str = ""


# Fields are in export order. A colon gives the destination column name.
# A trailing colon validates an export-only field without adding it to MySQL.
SOURCES = (
    Source("companies", "dim_companies", 635, "company_id company_name"),
    Source("chemicals", "dim_chemicals", 123, "chemical_id chemical_name"),
    Source("cas_identifiers", "dim_cas_identifiers", 134, "cas_id cas_number"),
    Source("csf_descriptions", "dim_csf_descriptions", 58167, "csf_id csf_description", "csf_description"),
    Source("primary_categories", "dim_primary_categories", 13, "primary_category_id primary_category"),
    Source(
        "brands", "dim_brands", 2714, "brand_id brand_name company_id",
        foreign_keys="company_id:companies",
    ),
    Source(
        "subcategories", "dim_subcategories", 92, "subcategory_id subcategory primary_category_id",
        foreign_keys="primary_category_id:primary_categories",
    ),
    Source(
        "products", "dim_products", 36972,
        "product_id product_name company_id brand_id brand_name:brand_name_source primary_category_id subcategory_id csf_id",
        "brand_id brand_name subcategory_id csf_id",
        "company_id:companies brand_id:brands primary_category_id:primary_categories "
        "subcategory_id:subcategories csf_id:csf_descriptions",
    ),
    Source(
        "chemical_reports", "fact_chemical_reports", 114635,
        "source_record_id product_id company_id brand_name:brand_name_source primary_category_id "
        "subcategory_id csf_id source_chemical_record_id chemical_id chemical_name:chemical_name_source "
        "cas_id cas_number:cas_number_source initial_date_reported most_recent_date_reported discontinued_date "
        "chemical_created_at chemical_updated_at chemical_date_removed:chemical_date_removed_original "
        "chemical_count chemical_date_removed_cleaned",
        "brand_name subcategory_id csf_id source_chemical_record_id chemical_name cas_number initial_date_reported "
        "most_recent_date_reported discontinued_date chemical_created_at chemical_updated_at chemical_date_removed "
        "chemical_count chemical_date_removed_cleaned",
        "product_id:products company_id:companies primary_category_id:primary_categories "
        "subcategory_id:subcategories csf_id:csf_descriptions chemical_id:chemicals cas_id:cas_identifiers",
    ),
    Source(
        "product_chemical", "bridge_product_chemical", 42388,
        "product_chemical_id product_id chemical_id cas_id cas_number:",
        "cas_number",
        "product_id:products chemical_id:chemicals cas_id:cas_identifiers",
    ),
)

INTEGER = re.compile(r"[0-9]+(?:\.0+)?\Z", re.ASCII)
DATE = re.compile(r"[0-9]{2}/[0-9]{2}/[0-9]{4}\Z", re.ASCII)
IDENTIFIER = re.compile(r"[A-Za-z0-9_]+\Z", re.ASCII)
TEXT_LIMITS = {
    "company_name": 500,
    "chemical_name": 500,
    "brand_name": 500,
    "primary_category": 255,
    "subcategory": 500,
    "cas_number": 50,
}


@dataclass
class Dataset:
    source: Source
    ddl: str
    columns: tuple[str, ...]
    rows: dict[int, tuple]


def identifier(name):
    if not IDENTIFIER.fullmatch(name):
        raise ValueError("Unexpected SQL identifier")
    return f"`{name}`"


def qualified(table):
    return f"{identifier(TARGET_SCHEMA)}.{identifier(table)}"


def convert(source, field, value, optional):
    if value == "":
        if (source.table, field) == CAS_EMPTY_STRING:
            return value  # The published dimension uses empty strings in this NOT NULL column.
        if field in optional:
            return None
        raise ValueError(f"{field} is empty")
    if field.endswith("_id") or field == "chemical_count":
        if not INTEGER.fullmatch(value):
            raise ValueError(f"{field} is not an unsigned integer")
        number = int(value.split(".", 1)[0])
        bit_width = 32 if field == "chemical_count" else 64
        if number >= 2**bit_width:
            raise ValueError(f"{field} exceeds its MySQL integer range")
        return number
    if "date" in field or field.endswith("_at"):
        if not DATE.fullmatch(value):
            raise ValueError(f"{field} must use DD/MM/YYYY")
        parsed = datetime.strptime(value, "%d/%m/%Y").date()
        if parsed.year < 1000:
            raise ValueError(f"{field} is outside the MySQL DATE range")
        return value if field == "chemical_date_removed" else parsed
    if field in TEXT_LIMITS and len(value) > TEXT_LIMITS[field]:
        raise ValueError(f"{field} exceeds its MySQL text length")
    if len(value.encode("utf-8")) > 65535:
        raise ValueError(f"{field} exceeds the MySQL TEXT byte limit")
    return value


def read_sources(repo_root):
    root = Path(repo_root)
    schema = (root / DDL_PATH).read_text(encoding="utf-8")
    datasets = {}
    for source in SOURCES:
        ddl_match = re.search(
            rf"^CREATE TABLE {identifier(source.table)} \(\n.+?^\) ENGINE=InnoDB [^;]+;",
            schema,
            flags=re.MULTILINE | re.DOTALL,
        )
        if ddl_match is None:
            raise ValueError(f"Missing source table definition for {source.table}")
        mapping = [field.split(":", 1) if ":" in field else (field, field) for field in source.fields.split()]
        header = tuple(field for field, _ in mapping)
        columns = tuple(column for _, column in mapping if column)
        defaults = ("record_origin",) if source.table in ("products", "chemical_reports") else ()
        optional = set(source.optional.split())
        foreign_keys = dict(pair.split(":") for pair in source.foreign_keys.split())
        rows = {}
        csv_path = root / EXPORT_PATH / f"{source.file}.csv"
        with csv_path.open(encoding="utf-8-sig", newline="") as handle:
            reader = csv.reader(handle, strict=True)
            if tuple(next(reader, ())) != header:
                raise ValueError(f"{csv_path.name} header differs from the expected export")
            for values in reader:
                try:
                    if len(values) != len(header):
                        raise ValueError("unexpected field count")
                    values_by_name = {
                        field: convert(source, field, value, optional)
                        for field, value in zip(header, values)
                    }
                    for field, parent in foreign_keys.items():
                        key = values_by_name[field]
                        if key is not None and key not in datasets[parent].rows:
                            raise ValueError(f"{field} references a missing {parent} primary key")
                    row_id = values_by_name[header[0]]
                    if row_id in rows:
                        raise ValueError("duplicate primary key")
                    row = tuple(values_by_name[field] for field, column in mapping if column)
                    rows[row_id] = row + ("CSCP_IMPORT",) if defaults else row
                except ValueError as exc:
                    raise ValueError(f"{csv_path.name} line {reader.line_num}: {exc}") from exc
        if len(rows) != source.count:
            raise ValueError(f"{csv_path.name}: expected {source.count} rows, found {len(rows)}")
        datasets[source.table] = Dataset(source, ddl_match[0].removesuffix(";"), columns + defaults, rows)
    return datasets


def sql_normal_form(ddl):
    return "\n".join(line.strip() for line in ddl.splitlines())


def check_session(connection, cursor):
    # PyMySQL uses an SSLSocket for an authenticated TLS connection.
    socket = getattr(connection, "_sock", None)
    if not (
        isinstance(socket, ssl.SSLSocket)
        and socket.context.check_hostname
        and socket.context.verify_mode == ssl.CERT_REQUIRED
        and socket.cipher()
        and socket.getpeercert()
    ):
        raise ValueError("Use a PyMySQL connection with TLS certificate and hostname verification")
    if not connection.get_autocommit():
        raise ValueError("Use a dedicated PyMySQL connection with autocommit=True")
    cursor.execute("SELECT DATABASE(), @@session.foreign_key_checks, @@session.sql_mode")
    schema, foreign_keys, sql_mode = cursor.fetchone()
    if schema != TARGET_SCHEMA:
        raise ValueError(f"Select the exact project schema {TARGET_SCHEMA}")
    if foreign_keys != 1 or not {"STRICT_TRANS_TABLES", "STRICT_ALL_TABLES"}.intersection(sql_mode.split(",")):
        raise ValueError("Enable foreign-key checks and a strict session SQL mode")


def inspect_tables(cursor, datasets):
    cursor.execute(
        "SELECT TABLE_NAME, TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA = %s",
        (TARGET_SCHEMA,),
    )
    existing = dict(cursor.fetchall())
    matching = set(existing).intersection(datasets)
    if not matching:
        if existing:
            raise ValueError("Project schema has other database objects and none of the expected source tables")
        return "absent"
    if matching != set(datasets):
        missing = ", ".join(sorted(set(datasets).difference(matching)))
        raise ValueError(f"Source tables are partially present. Missing: {missing}")
    cursor.execute(
        "SELECT EVENT_OBJECT_TABLE FROM information_schema.TRIGGERS WHERE EVENT_OBJECT_SCHEMA = %s",
        (TARGET_SCHEMA,),
    )
    if any(table in datasets for table, in cursor.fetchall()):
        raise ValueError("Source tables have triggers. A project database operator must review them first")
    for table, dataset in datasets.items():
        if existing[table] != "BASE TABLE":
            raise ValueError(f"{table} must be a base table")
        cursor.execute(f"SHOW CREATE TABLE {qualified(table)}")
        if sql_normal_form(cursor.fetchone()[1]) != sql_normal_form(dataset.ddl):
            raise ValueError(f"{table} does not match the committed MySQL table definition")
    return "present"


def inspect_data(connection, cursor, datasets):
    counts = {}
    for table in datasets:
        cursor.execute(f"SELECT COUNT(*) FROM {qualified(table)}")
        counts[table] = cursor.fetchone()[0]
    if all(count == 0 for count in counts.values()):
        return "empty"
    if any(counts[table] != dataset.source.count for table, dataset in datasets.items()):
        details = ", ".join(f"{table}={count}" for table, count in counts.items())
        raise ValueError(f"Project source data is partial or differs from the baseline: {details}")
    verify_rows(connection, datasets)
    return "loaded"


def verify_rows(connection, datasets):
    from pymysql.cursors import SSCursor

    for table, dataset in datasets.items():
        columns = ", ".join(map(identifier, dataset.columns))
        with connection.cursor(SSCursor) as stream:
            stream.execute(f"SELECT {columns} FROM {qualified(table)}")
            count = 0
            for row in stream:
                if row != dataset.rows.get(row[0]):
                    raise ValueError(f"{table} differs from the committed export at primary key {row[0]}")
                count += 1
            if count != dataset.source.count:
                raise ValueError(f"{table} did not return all expected source rows")


def insert_empty_tables(connection, cursor, datasets):
    # InnoDB at REPEATABLE READ locks the entire empty primary key range,
    # including gaps. Recheck every table before inserting the first row.
    cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ")
    cursor.execute("START TRANSACTION")
    try:
        for table, dataset in datasets.items():
            key = identifier(dataset.columns[0])
            cursor.execute(f"SELECT {key} FROM {qualified(table)} FORCE INDEX (PRIMARY) LIMIT 1 FOR UPDATE")
            if cursor.fetchone() is not None:
                raise ValueError(f"{table} acquired data after preflight")
        inspect_tables(cursor, datasets)
        for table, dataset in datasets.items():
            columns = ", ".join(map(identifier, dataset.columns))
            placeholders = ", ".join(["%s"] * len(dataset.columns))
            query = f"INSERT INTO {qualified(table)} ({columns}) VALUES ({placeholders})"
            rows = list(dataset.rows.values())
            for position in range(0, len(rows), 1000):
                batch = rows[position:position + 1000]
                if cursor.executemany(query, batch) != len(batch):
                    raise RuntimeError(f"{table} did not insert all expected source rows")
        verify_rows(connection, datasets)
        connection.commit()
    except BaseException:
        connection.rollback()
        raise


def inspect_project(connection, cursor, datasets):
    cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ")
    cursor.execute("START TRANSACTION READ ONLY, WITH CONSISTENT SNAPSHOT")
    try:
        if inspect_tables(cursor, datasets) == "absent":
            return "absent"
        return inspect_data(connection, cursor, datasets)
    finally:
        connection.rollback()


def load(connection, repo_root, apply=False, *, backup_confirmed=False):
    """Validate the CSVs and inspect or seed using a fresh, verified TLS connection.

    Apply requires an independently verified backup or snapshot. Source table
    creation, when required, precedes the transactional insert because MySQL DDL
    commits implicitly. A DDL error can leave some empty tables for operator review.
    """
    if apply and not backup_confirmed:
        raise ValueError("Confirm a verified project database backup before applying")
    datasets = read_sources(repo_root)
    with connection.cursor() as cursor:
        check_session(connection, cursor)
        if not apply:
            return inspect_project(connection, cursor, datasets)
        cursor.execute("SELECT GET_LOCK(%s, 0)", (LOAD_LOCK,))
        if cursor.fetchone()[0] != 1:
            raise ValueError("Another source loader holds the project database lock")
        try:
            state = inspect_project(connection, cursor, datasets)
            if state == "loaded":
                return state
            if state == "absent":
                for table, dataset in datasets.items():
                    ddl = dataset.ddl.replace(
                        f"CREATE TABLE {identifier(table)}", f"CREATE TABLE {qualified(table)}", 1
                    )
                    cursor.execute(ddl)
            insert_empty_tables(connection, cursor, datasets)
            return "seeded"
        finally:
            cursor.execute("SELECT RELEASE_LOCK(%s)", (LOAD_LOCK,))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--validate-files", action="store_true", help="check the committed CSV exports offline")
    parser.add_argument("--host")
    parser.add_argument("--port", type=int, default=3306)
    parser.add_argument("--user")
    parser.add_argument("--ca", type=Path, help="RDS CA trust bundle for certificate and hostname verification")
    parser.add_argument("--apply", action="store_true", help="create source tables if missing and seed empty tables")
    parser.add_argument("--backup-confirmed", action="store_true", help="attest to a separately verified backup")
    args = parser.parse_args()
    if args.validate_files:
        if args.apply:
            parser.error("--validate-files cannot be used with --apply")
        for table, dataset in read_sources(args.repo_root).items():
            print(f"{table} {len(dataset.rows)}")
        return
    if not all((args.host, args.user, args.ca)):
        parser.error("--host, --user, and --ca are required for database checks")
    if args.apply and not args.backup_confirmed:
        parser.error("--apply requires --backup-confirmed after verifying a backup")

    import pymysql

    with pymysql.connect(
        host=args.host,
        port=args.port,
        user=args.user,
        password=getpass.getpass("MySQL operator password or authentication token: "),
        database=TARGET_SCHEMA,
        ssl_ca=str(args.ca),
        ssl_verify_cert=True,
        ssl_verify_identity=True,
        autocommit=True,
        connect_timeout=10,
    ) as connection:
        print(load(connection, args.repo_root, args.apply, backup_confirmed=args.backup_confirmed))


if __name__ == "__main__":
    main()
