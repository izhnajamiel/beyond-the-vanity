"""Serve public CSCP analytics from the project's MySQL schema."""

import argparse
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from pathlib import Path
import re
import sys
import time
from urllib.parse import parse_qs

import pymysql


SCHEMA = "2026_3dsa_5_beyondthevanity"
SOURCE = "CSCP public reporting data · MySQL on AWS RDS"
CACHE_SECONDS = 300
CACHE_LIMIT = 32
CONFIG = Path("/etc/beyondthevanity-data/mysql.json")
FILTER_COLUMNS = {"category": "primary_category_id", "brand": "brand_id", "company": "company_id"}


def connect(config):
    if config["database"] != SCHEMA or config["port"] != 3306:
        raise ValueError("Unexpected MySQL target")
    return pymysql.connect(
        **config, ssl_verify_cert=True, ssl_verify_identity=True,
        charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor,
        connect_timeout=4, read_timeout=8, write_timeout=4,
    )


def all_rows(cursor, sql, params=None):
    cursor.execute(sql, params)
    return cursor.fetchall()


def dashboard_request(query):
    try:
        params = parse_qs(query, strict_parsing=True, keep_blank_values=True, max_num_fields=4)
    except ValueError as error:
        raise ValueError("Invalid dashboard filters") from error
    if params == {"options": ["1"]}:
        return "options", {}
    filters = {}
    for key, values in params.items():
        if len(values) != 1:
            raise ValueError("Invalid dashboard filters")
        value = values[0]
        if key == "year" and re.fullmatch(r"[1-9][0-9]{3}", value) and int(value) < 9999:
            filters[key] = int(value)
        elif key in FILTER_COLUMNS and re.fullmatch(r"[1-9][0-9]{0,14}", value):
            filters[key] = int(value)
        else:
            raise ValueError("Invalid dashboard filters")
    return "dashboard", filters


def dashboard_scope(filters):
    conditions = ["p.record_origin = 'CSCP_IMPORT'"]
    params = []
    for key, column in FILTER_COLUMNS.items():
        if key in filters:
            conditions.append(f"p.{column} = %s")
            params.append(filters[key])

    report_dates = ""
    if "year" in filters:
        dates = (f"{filters['year']}-01-01", f"{filters['year']+1}-01-01")
        conditions.append("""
            EXISTS (
                SELECT 1 FROM chemical_reports yr
                WHERE yr.product_id = p.product_id AND yr.record_origin = 'CSCP_IMPORT'
                    AND yr.initial_date_reported >= %s AND yr.initial_date_reported < %s
            )
        """)
        params.extend(dates)
        report_dates = "AND r.initial_date_reported >= %s AND r.initial_date_reported < %s"
        params.extend(dates)

    return f"""
        WITH selected_products AS (
            SELECT p.product_id, p.company_id, p.brand_id, p.primary_category_id
            FROM products p WHERE {' AND '.join(conditions)}
        ), selected_reports AS (
            SELECT r.product_id, r.chemical_id, r.discontinued_date, r.chemical_date_removed_cleaned,
                r.initial_date_reported, r.most_recent_date_reported
            FROM chemical_reports r JOIN selected_products p USING (product_id)
            WHERE r.record_origin = 'CSCP_IMPORT' {report_dates}
        )
    """, tuple(params)


def dashboard_options(cursor):
    options = {}
    for key, table, id_column, name_column in (
        ("categories", "primary_categories", "primary_category_id", "primary_category"),
        ("brands", "brands", "brand_id", "brand_name"),
        ("companies", "companies", "company_id", "company_name"),
    ):
        options[key] = all_rows(cursor, f"SELECT {id_column} id, {name_column} name FROM {table} ORDER BY name, id")
    options["years"] = [row["year"] for row in all_rows(cursor, """
        SELECT DISTINCT CAST(YEAR(initial_date_reported) AS CHAR) year
        FROM chemical_reports
        WHERE record_origin = 'CSCP_IMPORT' AND initial_date_reported IS NOT NULL
        ORDER BY year
    """)]
    return options


def dashboard(cursor, filters):
    scope, params = dashboard_scope(filters)

    def rows(query):
        return all_rows(cursor, scope + query, params or None)

    dimension_counts = """
        (SELECT COUNT(*) FROM companies) companies,
        (SELECT COUNT(*) FROM brands) brands,
        (SELECT COUNT(*) FROM chemicals) chemicals,
        (SELECT COUNT(*) FROM primary_categories) primaryCategories,
    """ if not filters else """
        (SELECT COUNT(DISTINCT company_id) FROM selected_products) companies,
        (SELECT COUNT(DISTINCT brand_id) FROM selected_products) brands,
        COUNT(DISTINCT chemical_id) chemicals,
        (SELECT COUNT(DISTINCT primary_category_id) FROM selected_products) primaryCategories,
    """
    counts = rows(f"""
        SELECT COUNT(*) records,
            (SELECT COUNT(*) FROM selected_products) products,
            {dimension_counts}
            COUNT(DISTINCT CASE WHEN discontinued_date IS NOT NULL THEN product_id END) discontinuedProducts,
            COUNT(chemical_date_removed_cleaned) chemicalRemovedRecords,
            COUNT(DISTINCT product_id, chemical_id) distinctProductChemicals,
            MIN(initial_date_reported) firstReport,
            MAX(most_recent_date_reported) latestReport
        FROM selected_reports
    """)[0]
    start, end = counts.pop("firstReport"), counts.pop("latestReport")
    if not filters and (not counts["records"] or not counts["products"] or not start or not end):
        raise RuntimeError("The CSCP reporting data has not been loaded")
    counts["avgChemicalsPerProduct"] = round(counts.pop("distinctProductChemicals") / (counts["products"] or 1), 2)
    return {
        "generatedFrom": SOURCE,
        "reportingWindow": {"start": start.isoformat() if start else "", "end": end.isoformat() if end else ""},
        "totals": counts,
        "topChemicals": rows("""
            SELECT c.chemical_name name, COUNT(DISTINCT r.product_id) count
            FROM selected_reports r JOIN chemicals c USING (chemical_id)
            GROUP BY c.chemical_id, c.chemical_name ORDER BY count DESC, name LIMIT 8
        """),
        "categories": rows("""
            SELECT c.primary_category name, COUNT(*) count
            FROM selected_products p JOIN primary_categories c USING (primary_category_id)
            GROUP BY c.primary_category_id, c.primary_category ORDER BY count DESC, name LIMIT 8
        """),
        "topCompanies": rows("""
            SELECT c.company_name name, COUNT(*) count
            FROM selected_products p JOIN companies c USING (company_id)
            GROUP BY c.company_id, c.company_name ORDER BY count DESC, name LIMIT 6
        """),
        "productsByInitialReportYear": rows("""
            SELECT CAST(YEAR(first_report) AS CHAR) year, COUNT(*) count FROM (
                SELECT MIN(initial_date_reported) first_report FROM selected_reports
                WHERE initial_date_reported IS NOT NULL
                GROUP BY product_id
            ) by_product GROUP BY CAST(YEAR(first_report) AS CHAR) ORDER BY year
        """),
        "chemicalsPerProduct": rows("""
            SELECT IF(chemical_count >= 5, '5+', CAST(COALESCE(chemical_count, 0) AS CHAR)) name, COUNT(*) count
            FROM selected_products p
            LEFT JOIN (
                SELECT product_id, COUNT(DISTINCT chemical_id) chemical_count
                FROM selected_reports GROUP BY product_id
            ) by_product USING (product_id)
            GROUP BY name ORDER BY name
        """),
    }


def imported(rows, kind, source_date=None, update_date=None):
    for row in rows:
        identifier = row.pop("id")
        row.update({
            "id": f"cscp-{kind}-{identifier}",
            "origin": "cscp_import",
            "source": "CSCP open data (CDPH)",
            "sourceRecordedAt": row.get(source_date),
            "updatedAt": row.get(update_date),
        })
    return rows


def management(cursor, totals):
    products = all_rows(cursor, """
        SELECT CAST(p.product_id AS CHAR) id, p.product_name name, CAST(p.product_id AS CHAR) cdphId,
            COALESCE(b.brand_name, p.brand_name_source) brand, c.company_name company,
            pc.primary_category primaryCategory, s.subcategory subCategory,
            MIN(r.initial_date_reported) initialReported, MAX(r.most_recent_date_reported) mostRecentReported,
            MAX(r.discontinued_date) discontinued, COUNT(DISTINCT r.chemical_id) chemicalCount
        FROM (SELECT * FROM products WHERE record_origin = 'CSCP_IMPORT' ORDER BY product_id LIMIT 100) p
        JOIN companies c USING (company_id) JOIN primary_categories pc USING (primary_category_id)
        LEFT JOIN brands b USING (brand_id) LEFT JOIN subcategories s USING (subcategory_id)
        LEFT JOIN chemical_reports r ON r.product_id = p.product_id AND r.record_origin = 'CSCP_IMPORT'
        GROUP BY p.product_id, p.product_name, b.brand_name, p.brand_name_source, c.company_name,
            pc.primary_category, s.subcategory ORDER BY p.product_id
    """)
    chemicals = all_rows(cursor, """
        SELECT c.chemical_id id, c.chemical_name name,
            GROUP_CONCAT(DISTINCT ca.cas_number ORDER BY ca.cas_number SEPARATOR ', ') casNumber,
            COUNT(DISTINCT r.product_id) productCount
        FROM chemicals c LEFT JOIN chemical_reports r ON r.chemical_id = c.chemical_id
            AND r.record_origin = 'CSCP_IMPORT'
        LEFT JOIN cas_identifiers ca USING (cas_id)
        GROUP BY c.chemical_id, c.chemical_name ORDER BY c.chemical_name LIMIT 500
    """)
    companies = all_rows(cursor, """
        SELECT c.company_id id, c.company_name name, CAST(c.company_id AS CHAR) companyId,
            COALESCE(brand_counts.brand_count, 0) brandCount, COALESCE(product_counts.product_count, 0) productCount
        FROM companies c
        LEFT JOIN (SELECT company_id, COUNT(*) brand_count FROM brands GROUP BY company_id) brand_counts USING (company_id)
        LEFT JOIN (SELECT company_id, COUNT(*) product_count FROM products WHERE record_origin = 'CSCP_IMPORT'
            GROUP BY company_id) product_counts USING (company_id)
        ORDER BY c.company_name LIMIT 1000
    """)
    reports = all_rows(cursor, """
        SELECT r.source_record_id id, p.product_name productName, CAST(r.product_id AS CHAR) cdphId,
            c.chemical_name chemicalName, ca.cas_number casNumber, r.chemical_created_at createdAt,
            r.chemical_updated_at updatedAt, r.chemical_date_removed_cleaned removedAt
        FROM chemical_reports r JOIN products p USING (product_id) JOIN chemicals c USING (chemical_id)
        JOIN cas_identifiers ca USING (cas_id)
        WHERE r.record_origin = 'CSCP_IMPORT' AND p.record_origin = 'CSCP_IMPORT'
        ORDER BY r.source_record_id LIMIT 300
    """)
    return {
        "database": {"connected": True, "writable": False, "message": "Connected to MySQL on AWS RDS. Public records are read-only."},
        "snapshot": {
            "file": SOURCE, "retrievedOn": "",
            "sampleNote": "Search and filters apply to up to 100 products, 300 reports, 500 chemicals, and 1,000 companies from the database.",
        },
        "totals": {"products": totals["products"], "chemicals": totals["chemicals"],
                   "companies": totals["companies"], "reports": totals["records"]},
        "products": imported(products, "product", "initialReported", "mostRecentReported"),
        "chemicals": imported(chemicals, "chemical"),
        "companies": imported(companies, "company"),
        "reports": imported(reports, "report", "createdAt", "updatedAt"),
        "activity": [],
    }


def read_data(config, endpoint, filters=None):
    with connect(config) as connection, connection.cursor() as cursor:
        cursor.execute("SET SESSION max_execution_time = 4000")
        cursor.execute("START TRANSACTION READ ONLY")
        if endpoint == "options":
            return dashboard_options(cursor)
        summary = dashboard(cursor, filters or {})
        if endpoint == "dashboard":
            return summary
        return management(cursor, summary["totals"])


def payload(data):
    return json.dumps(data, default=str, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()


class ApiServer(HTTPServer):
    def __init__(self, address, config):
        super().__init__(address, Handler)
        self.config = config
        self.cache = {}

    def data(self, endpoint, filters):
        key = endpoint, tuple(sorted(filters.items()))
        expires, cached = self.cache.get(key, (0, None))
        if time.monotonic() < expires:
            return cached
        result = payload(read_data(self.config, endpoint, filters))
        if len(self.cache) >= CACHE_LIMIT and key not in self.cache:
            del self.cache[next(iter(self.cache))]
        self.cache[key] = (time.monotonic() + CACHE_SECONDS, result)
        return result


class Handler(BaseHTTPRequestHandler):
    def log_request(self, *_args):
        pass

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if self.path == "/health":
            self.respond(200, b'{"status":"ok"}')
            return
        path, _, query = self.path.partition("?")
        if path not in ("/dashboard", "/management"):
            self.respond(404, b'{"error":"Not found"}')
            return
        try:
            endpoint, filters = dashboard_request(query) if path == "/dashboard" else ("management", {})
        except ValueError:
            self.respond(400, b'{"error":"Invalid dashboard filters"}')
            return
        try:
            body = self.server.data(endpoint, filters)
        except (pymysql.MySQLError, OSError, RuntimeError) as error:
            # The service log reports only the class, without driver diagnostics.
            print(f"Database read failed: {type(error).__name__}", file=sys.stderr)
            self.respond(503, b'{"error":"Database data unavailable"}')
            return
        self.respond(200, body)

    def respond(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", type=Path, default=CONFIG)
    parser.add_argument("--port", type=int, default=8461)
    parser.add_argument("--check", action="store_true")
    options = parser.parse_args()
    config = json.loads(options.config.read_text())
    if options.check:
        summary = read_data(config, "dashboard")
        records = read_data(config, "management")
        print(f"MySQL verified: {summary['totals']['records']} reports, {len(records['products'])} sample products.")
        return
    ApiServer(("127.0.0.1", options.port), config).serve_forever()


if __name__ == "__main__":
    main()
