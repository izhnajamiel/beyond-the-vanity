CREATE TABLE companies (company_id BIGINT PRIMARY KEY, company_name VARCHAR(200), record_origin VARCHAR(40));
CREATE TABLE brands (brand_id BIGINT PRIMARY KEY, brand_name VARCHAR(200), company_id BIGINT);
CREATE TABLE chemicals (chemical_id BIGINT PRIMARY KEY, chemical_name VARCHAR(200), record_origin VARCHAR(40));
CREATE TABLE primary_categories (primary_category_id BIGINT PRIMARY KEY, primary_category VARCHAR(200));
CREATE TABLE subcategories (subcategory_id BIGINT PRIMARY KEY, subcategory VARCHAR(200));
CREATE TABLE products (
  product_id BIGINT PRIMARY KEY, product_name VARCHAR(200), company_id BIGINT, brand_id BIGINT,
  brand_name_source VARCHAR(200), primary_category_id BIGINT, subcategory_id BIGINT,
  record_origin VARCHAR(40), updated_at DATETIME
);
CREATE TABLE chemical_reports (
  source_record_id BIGINT PRIMARY KEY, product_id BIGINT, chemical_id BIGINT, initial_date_reported DATE,
  discontinued_date DATE, most_recent_date_reported DATE, chemical_name_source VARCHAR(200), cas_number_source VARCHAR(50),
  record_origin VARCHAR(40), updated_at DATETIME
);
CREATE TABLE product_chemical (product_id BIGINT, chemical_id BIGINT, PRIMARY KEY (product_id, chemical_id));
CREATE TABLE audit_logs (
  audit_id BIGINT PRIMARY KEY, user_id BIGINT, action_type VARCHAR(20),
  table_name VARCHAR(100), record_key VARCHAR(255), action_timestamp DATETIME
);
INSERT INTO companies VALUES (1, 'CI fixture company', 'CSCP_IMPORT');
INSERT INTO brands VALUES (1, 'CI fixture brand', 1);
INSERT INTO chemicals VALUES (1, 'CI fixture chemical', 'CSCP_IMPORT');
INSERT INTO primary_categories VALUES (1, 'CI fixture category');
INSERT INTO subcategories VALUES (1, 'CI fixture subcategory');
INSERT INTO products VALUES (1, 'CI fixture lipstick', 1, 1, 'CI fixture brand', 1, 1, 'CSCP_IMPORT', '2012-01-02');
INSERT INTO chemical_reports VALUES (1, 1, 1, '2012-01-01', NULL, '2012-01-01', 'CI fixture chemical', '1-00-0', 'CSCP_IMPORT', '2012-01-02');
INSERT INTO product_chemical VALUES (1, 1);
ALTER USER 'vanity_ci'@'%' WITH MAX_USER_CONNECTIONS 1;
