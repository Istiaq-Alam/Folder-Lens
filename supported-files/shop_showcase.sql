-- =====================================================================
-- Folder Lens — SQL preview showcase
-- A small storefront schema that exercises every segment the previewer
-- understands: CREATE TABLE, primary keys, composite keys, unique keys,
-- foreign keys, NOT NULL, defaults, NULLs, every column family, and
-- multi-row INSERT statements. Indexes, views, triggers and transactions
-- are included so the statement counter has something to count too.
-- =====================================================================

DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS shipments;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS customers;

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------
CREATE TABLE customers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NULL,
  country CHAR(2) NOT NULL DEFAULT 'US',
  tier ENUM('bronze', 'silver', 'gold', 'platinum') NOT NULL DEFAULT 'bronze',
  loyalty_points INT NOT NULL DEFAULT 0,
  marketing_opt_in TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_email (email),
  KEY idx_customers_country (country)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO customers (id, email, full_name, phone, country, tier, loyalty_points, marketing_opt_in, notes, created_at) VALUES
  (1, 'ada@example.com', 'Ada Lovelace', '+44 20 7946 0018', 'GB', 'platinum', 1840, 1, 'Early beta tester.', '2024-01-12 09:30:00'),
  (2, 'grace@example.com', 'Grace Hopper', NULL, 'US', 'gold', 960, 1, NULL, '2024-02-03 14:05:00'),
  (3, 'linus@example.com', 'Linus Torvalds', '+358 9 1234 567', 'FI', 'silver', 410, 0, 'Prefers email only.', '2024-02-19 18:44:00'),
  (4, 'margaret@example.com', 'Margaret Hamilton', '+1 617 555 0142', 'US', 'gold', 720, 1, NULL, '2024-03-01 11:20:00'),
  (5, 'alan@example.com', 'Alan Turing', NULL, 'GB', 'bronze', 85, 0, NULL, '2024-03-17 08:12:00'),
  (6, 'katherine@example.com', 'Katherine Johnson', '+1 757 555 0199', 'US', 'silver', 505, 1, 'Shipping to office.', '2024-04-02 16:48:00');

-- ---------------------------------------------------------------------
-- Categories (self-referencing foreign key)
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(90) NOT NULL,
  parent_id INT UNSIGNED NULL,
  position INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_slug (slug),
  CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories (id)
) ENGINE=InnoDB;

INSERT INTO categories (id, name, slug, parent_id, position, is_visible) VALUES
  (1, 'Books', 'books', NULL, 1, 1),
  (2, 'Science', 'science', 1, 1, 1),
  (3, 'Computing', 'computing', 1, 2, 1),
  (4, 'Hardware', 'hardware', NULL, 2, 1),
  (5, 'Peripherals', 'peripherals', 4, 1, 1),
  (6, 'Clearance', 'clearance', NULL, 99, 0);

-- ---------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------
CREATE TABLE products (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NULL,
  sku VARCHAR(40) NOT NULL,
  name VARCHAR(160) NOT NULL,
  description TEXT NULL,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  compare_at_price DECIMAL(10, 2) NULL,
  cost DECIMAL(10, 2) NULL,
  stock INT NOT NULL DEFAULT 0,
  weight_kg DECIMAL(6, 3) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  attributes JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_sku (sku),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id)
) ENGINE=InnoDB;

INSERT INTO products (id, category_id, sku, name, description, price, compare_at_price, cost, stock, weight_kg, is_active, attributes) VALUES
  (1, 3, 'BK-ALGO-01', 'Algorithms, 4th Edition', 'Classic reference on algorithm design.', 54.99, 69.99, 31.25, 42, 1.180, 1, '{"pages": 976, "edition": 4}'),
  (2, 2, 'BK-COSMOS-02', 'Cosmos', 'Illustrated tour of the universe.', 24.50, NULL, 12.10, 18, 0.840, 1, '{"pages": 432, "edition": 1}'),
  (3, 3, 'BK-CLEAN-03', 'Clean Code', 'A handbook of agile software craftsmanship.', 39.95, 44.95, 21.00, 0, 0.760, 1, '{"pages": 464, "edition": 1}'),
  (4, 4, 'HW-KEY-10', 'Mechanical Keyboard TKL', 'Tenkeyless keyboard with tactile switches.', 119.00, 139.00, 68.40, 25, 0.920, 1, '{"layout": "TKL", "switches": "brown"}'),
  (5, 5, 'HW-MOUSE-11', 'Precision Mouse', 'Wireless mouse with 8 programmable buttons.', 49.00, NULL, 19.75, 63, 0.140, 1, '{"dpi": 16000, "battery_hours": 70}'),
  (6, 5, 'HW-HUB-12', 'USB-C Hub 7-in-1', 'HDMI, USB-A, SD, and power delivery.', 34.95, 39.95, 14.20, 7, 0.095, 1, '{"ports": 7, "pd_watts": 100}'),
  (7, 4, 'HW-MON-13', '27-inch 4K Monitor', 'IPS panel with USB-C input.', 329.00, 379.00, 240.00, 3, 4.600, 1, '{"panel": "IPS", "hz": 60}'),
  (8, 2, 'BK-PHYS-04', 'Physics for Engineers', 'Applied mechanics and thermodynamics.', 61.00, NULL, 33.50, 11, 1.420, 0, '{"pages": 812, "edition": 6}');

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------
CREATE TABLE orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_number CHAR(12) NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  status ENUM('pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded') NOT NULL DEFAULT 'pending',
  subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  tax DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  shipping DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  total DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  notes VARCHAR(255) NULL,
  placed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at TIMESTAMP NULL DEFAULT NULL,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_number (order_number),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
) ENGINE=InnoDB;

INSERT INTO orders (id, order_number, customer_id, status, subtotal, tax, shipping, total, currency, notes, placed_at, paid_at) VALUES
  (1, 'ORD-2024-0001', 1, 'delivered', 54.99, 4.40, 0.00, 59.39, 'USD', NULL, '2024-04-05 10:15:00', '2024-04-05 10:16:00'),
  (2, 'ORD-2024-0002', 2, 'shipped', 153.95, 12.32, 9.50, 175.77, 'USD', 'Leave with concierge.', '2024-04-07 13:42:00', '2024-04-07 13:44:00'),
  (3, 'ORD-2024-0003', 3, 'paid', 24.50, 1.96, 4.95, 31.41, 'USD', NULL, '2024-04-09 09:02:00', '2024-04-09 09:03:00'),
  (4, 'ORD-2024-0004', 4, 'pending', 329.00, 26.32, 0.00, 355.32, 'USD', 'Ask before shipping.', '2024-04-10 17:25:00', NULL),
  (5, 'ORD-2024-0005', 5, 'cancelled', 39.95, 3.20, 4.95, 48.10, 'USD', 'Customer changed their mind.', '2024-04-11 08:48:00', NULL),
  (6, 'ORD-2024-0006', 6, 'delivered', 83.95, 6.72, 9.50, 100.17, 'USD', NULL, '2024-04-12 19:10:00', '2024-04-12 19:11:00'),
  (7, 'ORD-2024-0007', 1, 'refunded', 34.95, 2.80, 4.95, 42.70, 'USD', 'Faulty hub, refunded in full.', '2024-04-15 11:33:00', '2024-04-15 11:34:00');

-- ---------------------------------------------------------------------
-- Order items (composite primary key + two foreign keys)
-- ---------------------------------------------------------------------
CREATE TABLE order_items (
  order_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL,
  discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  line_total DECIMAL(12, 2) NOT NULL,
  PRIMARY KEY (order_id, product_id),
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB;

INSERT INTO order_items (order_id, product_id, quantity, unit_price, discount, line_total) VALUES
  (1, 1, 1, 54.99, 0.00, 54.99),
  (2, 4, 1, 119.00, 0.00, 119.00),
  (2, 6, 1, 34.95, 0.00, 34.95),
  (3, 2, 1, 24.50, 0.00, 24.50),
  (4, 7, 1, 329.00, 0.00, 329.00),
  (5, 3, 1, 39.95, 0.00, 39.95),
  (6, 2, 1, 24.50, 0.00, 24.50),
  (6, 5, 1, 49.00, 5.00, 44.00),
  (6, 6, 1, 34.95, 19.50, 15.45),
  (7, 6, 1, 34.95, 0.00, 34.95);

-- ---------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------
CREATE TABLE payments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  provider VARCHAR(40) NOT NULL,
  transaction_ref VARCHAR(120) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  status ENUM('authorized', 'captured', 'failed', 'refunded') NOT NULL DEFAULT 'authorized',
  paid_at TIMESTAMP NULL DEFAULT NULL,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_ref (transaction_ref),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders (id)
) ENGINE=InnoDB;

INSERT INTO payments (id, order_id, provider, transaction_ref, amount, currency, status, paid_at) VALUES
  (1, 1, 'stripe', 'ch_3Px001', 59.39, 'USD', 'captured', '2024-04-05 10:16:00'),
  (2, 2, 'stripe', 'ch_3Px002', 175.77, 'USD', 'captured', '2024-04-07 13:44:00'),
  (3, 3, 'paypal', 'PAY-88X21', 31.41, 'USD', 'captured', '2024-04-09 09:03:00'),
  (4, 6, 'stripe', 'ch_3Px006', 100.17, 'USD', 'captured', '2024-04-12 19:11:00'),
  (5, 7, 'stripe', 'ch_3Px007', 42.70, 'USD', 'refunded', '2024-04-15 11:34:00');

-- ---------------------------------------------------------------------
-- Shipments
-- ---------------------------------------------------------------------
CREATE TABLE shipments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  carrier VARCHAR(60) NOT NULL,
  tracking_number VARCHAR(80) NULL,
  shipped_at TIMESTAMP NULL DEFAULT NULL,
  delivered_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_shipments_order (order_id),
  CONSTRAINT fk_shipments_order FOREIGN KEY (order_id) REFERENCES orders (id)
) ENGINE=InnoDB;

INSERT INTO shipments (id, order_id, carrier, tracking_number, shipped_at, delivered_at) VALUES
  (1, 1, 'DHL Express', 'DHL-9912-3320', '2024-04-05 16:00:00', '2024-04-08 11:12:00'),
  (2, 2, 'UPS', '1Z-8842-0031', '2024-04-08 09:30:00', NULL),
  (3, 6, 'FedEx', NULL, NULL, NULL);

-- ---------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NULL,
  rating TINYINT UNSIGNED NOT NULL DEFAULT 5,
  title VARCHAR(160) NOT NULL,
  body TEXT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  helpful_votes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT fk_reviews_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
) ENGINE=InnoDB;

INSERT INTO reviews (id, product_id, customer_id, rating, title, body, is_verified, helpful_votes) VALUES
  (1, 1, 1, 5, 'Still the definitive reference', 'Clear explanations and excellent exercises.', 1, 34),
  (2, 4, 2, 4, 'Great feel, slightly loud', 'Tactile switches are satisfying but noisy in an open office.', 1, 12),
  (3, 6, 6, 2, 'Stopped working after a month', 'The HDMI port failed; support was helpful though.', 1, 27),
  (4, 2, NULL, 5, 'Beautiful book', NULL, 0, 8);

-- ---------------------------------------------------------------------
-- Audit log (no inserts: demonstrates the empty-result segment)
-- ---------------------------------------------------------------------
CREATE TABLE audit_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor VARCHAR(120) NULL,
  action VARCHAR(80) NOT NULL,
  entity VARCHAR(80) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  payload JSON NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Everything else the preview counts but does not visualise
-- ---------------------------------------------------------------------
CREATE INDEX idx_products_price ON products (price);
CREATE INDEX idx_orders_status_placed ON orders (status, placed_at);
CREATE UNIQUE INDEX uq_products_name_category ON products (name, category_id);

ALTER TABLE customers ADD COLUMN referral_code VARCHAR(24) NULL AFTER country;
ALTER TABLE products MODIFY COLUMN description TEXT NOT NULL;

CREATE OR REPLACE VIEW v_order_totals AS
  SELECT o.id, o.order_number, c.full_name AS customer,
         o.total, o.status, o.placed_at
  FROM orders o
  JOIN customers c ON c.id = o.customer_id;

CREATE TRIGGER trg_orders_updated
BEFORE UPDATE ON orders
FOR EACH ROW
  SET NEW.updated_at = CURRENT_TIMESTAMP;

START TRANSACTION;
UPDATE products SET stock = stock - 1 WHERE id = 4 AND stock > 0;
INSERT INTO audit_log (actor, action, entity, entity_id, payload)
  VALUES ('system', 'stock.decrement', 'products', 4, '{"delta": -1}');
COMMIT;

-- A final insert for a table that has no CREATE TABLE in this dump. The
-- preview renders it as an "insert only" segment.
INSERT INTO legacy_visitors (visited_at, page, referrer) VALUES
  ('2024-04-16 08:00:00', '/', 'https://example.com'),
  ('2024-04-16 08:01:00', '/books/clean-code', 'https://example.com');

SET FOREIGN_KEY_CHECKS = 1;
-- End of Folder Lens SQL showcase.
