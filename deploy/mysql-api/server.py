"""Serve public CSCP analytics from the project's MySQL schema."""

import argparse
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from pathlib import Path
import sys
import time

import pymysql


SCHEMA = "2026_3dsa_5_beyondthevanity"
SOURCE = "CSCP public reporting data · MySQL on AWS RDS"
CACHE_SECONDS = 300
CONFIG = Path("/etc/beyondthevanity-data/mysql.json")


def connect(config):
    if config["database"] != SCHEMA or config["port"] != 3306:
        raise ValueError("Unexpected MySQL target")
    return pymysql.connect(
        **config, ssl_verify_cert=True, ssl_verify_identity=True,
        charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor,
        connect_timeout=4, read_timeout=8, write_timeout=4,
    )


def all_rows(cursor, sql):
    cursor.execute(sql)
    return cursor.fetchall()


def dashboard(cursor):
    counts = all_rows(cursor, """
        SELECT COUNT(*) records,
            (SELECT COUNT(*) FROM products WHERE record_origin = 'CSCP_IMPORT') products,
            (SELECT COUNT(*) FROM companies) companies,
            (SELECT COUNT(*) FROM brands) brands,
            (SELECT COUNT(*) FROM chemicals) chemicals,
            (SELECT COUNT(*) FROM primary_categories) primaryCategories,
            COUNT(DISTINCT CASE WHEN discontinued_date IS NOT NULL THEN product_id END) discontinuedProducts,
            COUNT(chemical_date_removed_cleaned) chemicalRemovedRecords,
            COUNT(DISTINCT product_id, chemical_id) distinctProductChemicals,
            MIN(initial_date_reported) firstReport,
            MAX(most_recent_date_reported) latestReport
        FROM chemical_reports WHERE record_origin = 'CSCP_IMPORT'
    """)[0]
    start, end = counts.pop("firstReport"), counts.pop("latestReport")
    if not counts["records"] or not counts["products"] or not start or not end:
        raise RuntimeError("The CSCP reporting data has not been loaded")
    counts["avgChemicalsPerProduct"] = round(counts.pop("distinctProductChemicals") / counts["products"], 2)
    return {
        "generatedFrom": SOURCE,
        "reportingWindow": {"start": start.isoformat(), "end": end.isoformat()},
        "totals": counts,
        "topChemicals": all_rows(cursor, """
            SELECT c.chemical_name name, COUNT(DISTINCT r.product_id) count
            FROM chemical_reports r JOIN chemicals c USING (chemical_id)
            WHERE r.record_origin = 'CSCP_IMPORT'
            GROUP BY c.chemical_id, c.chemical_name ORDER BY count DESC, name LIMIT 8
        """),
        "categories": all_rows(cursor, """
            SELECT c.primary_category name, COUNT(*) count
            FROM products p JOIN primary_categories c USING (primary_category_id)
            WHERE p.record_origin = 'CSCP_IMPORT'
            GROUP BY c.primary_category_id, c.primary_category ORDER BY count DESC, name LIMIT 8
        """),
        "topCompanies": all_rows(cursor, """
            SELECT c.company_name name, COUNT(*) count
            FROM products p JOIN companies c USING (company_id)
            WHERE p.record_origin = 'CSCP_IMPORT'
            GROUP BY c.company_id, c.company_name ORDER BY count DESC, name LIMIT 6
        """),
        "productsByInitialReportYear": all_rows(cursor, """
            SELECT CAST(YEAR(first_report) AS CHAR) year, COUNT(*) count FROM (
                SELECT MIN(initial_date_reported) first_report FROM chemical_reports
                WHERE record_origin = 'CSCP_IMPORT' AND initial_date_reported IS NOT NULL
                GROUP BY product_id
            ) by_product GROUP BY CAST(YEAR(first_report) AS CHAR) ORDER BY year
        """),
        "chemicalsPerProduct": all_rows(cursor, """
            SELECT IF(chemical_count >= 5, '5+', CAST(chemical_count AS CHAR)) name, COUNT(*) count
            FROM (
                SELECT p.product_id, COUNT(DISTINCT r.chemical_id) chemical_count FROM products p
                LEFT JOIN chemical_reports r ON r.product_id = p.product_id AND r.record_origin = 'CSCP_IMPORT'
                WHERE p.record_origin = 'CSCP_IMPORT' GROUP BY p.product_id
            ) by_product GROUP BY name ORDER BY name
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


def read_data(config, dashboard_only=False):
    with connect(config) as connection, connection.cursor() as cursor:
        cursor.execute("SET SESSION max_execution_time = 4000")
        cursor.execute("START TRANSACTION READ ONLY")
        summary = dashboard(cursor)
        if dashboard_only:
            return summary
        return management(cursor, summary["totals"])


def payload(data):
    return json.dumps(data, default=str, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()


class ApiServer(HTTPServer):
    def __init__(self, address, config):
        super().__init__(address, Handler)
        self.config = config
        self.cache = {}

    def data(self, endpoint):
        expires, cached = self.cache.get(endpoint, (0, None))
        if time.monotonic() < expires:
            return cached
        result = payload(read_data(self.config, dashboard_only=endpoint == "dashboard"))
        self.cache[endpoint] = (time.monotonic() + CACHE_SECONDS, result)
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
        if self.path not in ("/dashboard", "/management"):
            self.respond(404, b'{"error":"Not found"}')
            return
        try:
            body = self.server.data(self.path[1:])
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
        summary = read_data(config, dashboard_only=True)
        records = read_data(config)
        print(f"MySQL verified: {summary['totals']['records']} reports, {len(records['products'])} sample products.")
        return
    ApiServer(("127.0.0.1", options.port), config).serve_forever()


if __name__ == "__main__":
    main()
