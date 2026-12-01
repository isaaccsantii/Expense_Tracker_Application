-- Pocket Ledger (CS 312 Group Project) - ExpenseDB schema
-- Create an empty database named ExpenseDB first, then run this file, then seed.sql.
-- Running this file again resets the database.

DROP TABLE IF EXISTS budgets;
DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  user_id    SERIAL       PRIMARY KEY,
  username   VARCHAR(30)  NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,              -- bcrypt hash
  full_name  VARCHAR(255) NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- Built-in categories have user_id NULL and are shared by everyone.
-- Custom categories (Phase 2) belong to one user and are deleted with that user.
CREATE TABLE categories (
  category_id SERIAL      PRIMARY KEY,
  user_id     INTEGER     REFERENCES users(user_id) ON DELETE CASCADE,
  name        VARCHAR(30) NOT NULL,
  color       VARCHAR(7)  NOT NULL CHECK (color ~ '^#[0-9a-fA-F]{6}$'),   -- hex color used in the UI
  created_at  TIMESTAMP   NOT NULL DEFAULT NOW()
);

-- A name can't repeat among the built-ins or within one user's own categories, ignoring case.
-- UNIQUE treats every NULL as different, so COALESCE maps the built-ins' NULL user_id to 0.
CREATE UNIQUE INDEX uq_category_name ON categories (COALESCE(user_id, 0), LOWER(name));

CREATE TABLE expenses (
  expense_id   SERIAL        PRIMARY KEY,
  user_id      INTEGER       NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  category_id  INTEGER       NOT NULL REFERENCES categories(category_id),
  amount       NUMERIC(10,2) NOT NULL CHECK (amount > 0),   -- NUMERIC avoids floating-point rounding errors
  expense_date DATE          NOT NULL,
  description  VARCHAR(255),
  created_at   TIMESTAMP     NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMP
);

CREATE INDEX idx_expenses_user_date ON expenses(user_id, expense_date);

-- Phase 2: one monthly spending limit per user per category.
-- It applies to every month, and is removed automatically if its category is deleted.
CREATE TABLE budgets (
  budget_id     SERIAL        PRIMARY KEY,
  user_id       INTEGER       NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  category_id   INTEGER       NOT NULL REFERENCES categories(category_id) ON DELETE CASCADE,
  monthly_limit NUMERIC(10,2) NOT NULL CHECK (monthly_limit > 0),
  created_at    TIMESTAMP     NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMP,
  UNIQUE (user_id, category_id)
);
