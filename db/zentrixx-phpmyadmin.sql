-- ZENTRIXX. Схема для отдельной учебной базы MySQL 8.0.16+ или MariaDB 10.6+.
-- Сначала выберите пустую базу в phpMyAdmin. Импорт содержит учебные записи.
SET NAMES utf8mb4;

CREATE TABLE accounts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  name VARCHAR(60) NOT NULL,
  salt VARBINARY(16) NOT NULL,
  password_hash VARBINARY(64) NOT NULL,
  avatar MEDIUMTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE account_admins (
  account_id BIGINT UNSIGNED PRIMARY KEY,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE account_sessions (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  account_id BIGINT UNSIGNED NOT NULL,
  expires_at BIGINT UNSIGNED NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE account_notices (
  account_id BIGINT UNSIGNED PRIMARY KEY,
  created_at BIGINT UNSIGNED NOT NULL,
  `read` TINYINT UNSIGNED NOT NULL DEFAULT 0 CHECK (`read` IN (0, 1)),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE store_products (
  slug VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  title_en VARCHAR(140) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  description_en TEXT NOT NULL,
  price INT UNSIGNED CHECK (price BETWEEN 1 AND 99999999),
  category ENUM('packs', 'education', 'sfx', 'design', 'tools') NOT NULL,
  visible TINYINT UNSIGNED NOT NULL CHECK (visible IN (0, 1)),
  cover VARCHAR(255) NOT NULL DEFAULT '',
  media_type VARCHAR(32),
  media MEDIUMBLOB,
  revision BIGINT UNSIGNED NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE account_order_drafts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id BIGINT UNSIGNED NOT NULL,
  product VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  amount INT UNSIGNED NOT NULL,
  created_at BIGINT UNSIGNED NOT NULL,
  UNIQUE (account_id, product),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (product) REFERENCES store_products(slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE account_demo_orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id BIGINT UNSIGNED NOT NULL,
  product VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  email VARCHAR(254) NOT NULL,
  promotion VARCHAR(20) NOT NULL,
  method ENUM('card', 'sbp') NOT NULL,
  amount INT UNSIGNED NOT NULL,
  created_at BIGINT UNSIGNED NOT NULL,
  UNIQUE (account_id, product),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (product) REFERENCES store_products(slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE account_order_notices (
  order_id BIGINT UNSIGNED PRIMARY KEY,
  account_id BIGINT UNSIGNED NOT NULL,
  created_at BIGINT UNSIGNED NOT NULL,
  `read` TINYINT UNSIGNED NOT NULL DEFAULT 0 CHECK (`read` IN (0, 1)),
  FOREIGN KEY (order_id) REFERENCES account_demo_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE admin_order_notes (
  order_id BIGINT UNSIGNED PRIMARY KEY,
  note VARCHAR(1000) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES account_demo_orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE admin_order_stages (
  order_id BIGINT UNSIGNED PRIMARY KEY,
  stage ENUM('new', 'review', 'done') NOT NULL,
  FOREIGN KEY (order_id) REFERENCES account_demo_orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE store_order_titles (
  order_id BIGINT UNSIGNED PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES account_demo_orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE site_page_copy (
  page ENUM('home', 'store', 'works', 'services') PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  body TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE site_blocks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  page ENUM('home', 'store', 'works', 'services') NOT NULL,
  title VARCHAR(140) NOT NULL,
  body TEXT NOT NULL,
  position INT UNSIGNED NOT NULL CHECK (position <= 9999),
  published TINYINT UNSIGNED NOT NULL CHECK (published IN (0, 1)),
  media_type VARCHAR(32),
  media MEDIUMBLOB,
  media_alt VARCHAR(200) NOT NULL,
  revision BIGINT UNSIGNED NOT NULL DEFAULT 1,
  INDEX site_blocks_page_order (page, published, position, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TRIGGER zentrixx_welcome AFTER INSERT ON accounts
FOR EACH ROW INSERT INTO account_notices (account_id, created_at)
VALUES (NEW.id, UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000);

CREATE TRIGGER zentrixx_order_notice AFTER INSERT ON account_demo_orders
FOR EACH ROW INSERT INTO account_order_notices (order_id, account_id, created_at)
VALUES (NEW.id, NEW.account_id, NEW.created_at);

CREATE TRIGGER zentrixx_order_title AFTER INSERT ON account_demo_orders
FOR EACH ROW INSERT INTO store_order_titles (order_id, title)
SELECT NEW.id, title FROM store_products WHERE slug = NEW.product;

START TRANSACTION;
INSERT INTO store_products (slug, title, title_en, description, description_en, price, category, visible, cover) VALUES
  ('title-template', 'Шаблон титров', 'Title template', 'Редактируемый проект After Effects.', 'Editable After Effects project.', 1490, 'design', 1, '/assets/type.svg'),
  ('transitions', 'Графические переходы', 'Graphic transitions', 'Набор переходов для видеомонтажа.', 'A set of transitions for video editing.', 500, 'packs', 1, '/assets/transitions.svg'),
  ('footage-4k', 'Футажи 4K', '4K footage', 'Материалы для монтажа и композитинга.', 'Footage for editing and compositing.', NULL, 'packs', 1, '/assets/banner-preview-cases.webp'),
  ('sfx-pack', 'SFX Pack', 'SFX Pack', 'Звуковые эффекты для монтажа. Аудиопревью готовится.', 'Sound effects for editing. Audio preview is pending.', NULL, 'sfx', 1, '/assets/bold.svg');

-- Байты солей и хешей в этих строках служат заполнителями. Учебные записи не предназначены для входа на сайт.
INSERT INTO accounts (id, email, name, salt, password_hash) VALUES
  (1, 'admin@example.test', 'Администратор', RANDOM_BYTES(16), RANDOM_BYTES(64)),
  (2, 'buyer@example.test', 'Покупатель', RANDOM_BYTES(16), RANDOM_BYTES(64));
INSERT INTO account_admins (account_id) VALUES (1);

INSERT INTO account_demo_orders (id, account_id, product, email, promotion, method, amount, created_at) VALUES
  (1, 2, 'transitions', 'buyer@example.test', 'DEMO10', 'card', 450, UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000),
  (2, 2, 'title-template', 'buyer@example.test', '', 'sbp', 1490, UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000);
INSERT INTO admin_order_stages (order_id, stage) VALUES (2, 'review');
INSERT INTO admin_order_notes (order_id, note) VALUES (2, 'Уточнить состав файла перед выдачей.');
INSERT INTO site_blocks (page, title, body, position, published, media_alt) VALUES
  ('works', 'Подборка работ', 'Избранные примеры анимации и композитинга.', 10, 0, '');
COMMIT;
