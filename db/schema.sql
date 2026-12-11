PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  salt BLOB NOT NULL,
  password_hash BLOB NOT NULL,
  avatar TEXT
) STRICT;
CREATE TABLE IF NOT EXISTS account_notices (
  account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TRIGGER IF NOT EXISTS account_welcome_notice AFTER INSERT ON accounts
BEGIN
  INSERT INTO account_notices (account_id, created_at) VALUES (NEW.id, unixepoch() * 1000);
END;
CREATE TABLE IF NOT EXISTS account_order_drafts (
  id INTEGER PRIMARY KEY,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  product TEXT NOT NULL,
  amount INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (account_id, product)
) STRICT;
CREATE TABLE IF NOT EXISTS account_demo_orders (
  id INTEGER PRIMARY KEY,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  product TEXT NOT NULL,
  email TEXT NOT NULL,
  promotion TEXT NOT NULL,
  method TEXT NOT NULL,
  amount INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (account_id, product)
) STRICT;
CREATE TABLE IF NOT EXISTS account_order_notices (
  order_id INTEGER PRIMARY KEY REFERENCES account_demo_orders(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TRIGGER IF NOT EXISTS account_demo_order_notice AFTER INSERT ON account_demo_orders
BEGIN
  INSERT INTO account_order_notices (order_id, account_id, created_at)
  VALUES (NEW.id, NEW.account_id, NEW.created_at);
END;
CREATE TABLE IF NOT EXISTS account_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS account_admins (
  account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE
) STRICT;
CREATE TABLE IF NOT EXISTS site_blocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page TEXT NOT NULL CHECK (page IN ('home', 'store', 'works', 'services')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  position INTEGER NOT NULL,
  published INTEGER NOT NULL CHECK (published IN (0, 1)),
  media_type TEXT,
  media BLOB,
  media_alt TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE INDEX IF NOT EXISTS site_blocks_page_order ON site_blocks(page, published, position, id);

CREATE TABLE IF NOT EXISTS site_page_copy (
  page TEXT PRIMARY KEY CHECK (page IN ('home', 'store', 'works', 'services')),
  title TEXT NOT NULL,
  body TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS admin_order_notes (
  order_id INTEGER PRIMARY KEY REFERENCES account_demo_orders(id) ON DELETE CASCADE,
  note TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS store_products (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  price INTEGER CHECK (price BETWEEN 1 AND 99999999),
  category TEXT NOT NULL CHECK (category IN ('packs', 'education', 'sfx', 'design', 'tools')),
  visible INTEGER NOT NULL CHECK (visible IN (0, 1)),
  cover TEXT NOT NULL DEFAULT '',
  media_type TEXT,
  media BLOB,
  revision INTEGER NOT NULL DEFAULT 1
) STRICT;

CREATE TABLE IF NOT EXISTS admin_order_stages (
  order_id INTEGER PRIMARY KEY REFERENCES account_demo_orders(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('new', 'review', 'done'))
) STRICT;

CREATE TABLE IF NOT EXISTS store_order_titles (
  order_id INTEGER PRIMARY KEY REFERENCES account_demo_orders(id) ON DELETE CASCADE,
  title TEXT NOT NULL
) STRICT;

CREATE TRIGGER IF NOT EXISTS store_order_title AFTER INSERT ON account_demo_orders
BEGIN
  INSERT INTO store_order_titles (order_id, title)
  SELECT NEW.id, title FROM store_products WHERE slug = NEW.product;
END;
