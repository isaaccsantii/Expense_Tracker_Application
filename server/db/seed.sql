-- Pocket Ledger - demo data
-- Demo accounts (passwords are stored as bcrypt hashes):
--   isaac_s / Lumberjack26!
--   demo    / Demo1234!
--
-- Expense dates are relative to the day you run this file: "months_ago" 0 is the current month,
-- 1 is last month, and so on. The current month only gets expenses up to today, so the demo always
-- has a month in progress plus three full months behind it. Days stop at 28 so every month has them.

INSERT INTO users (username, password, full_name) VALUES
  ('isaac_s', '$2b$10$C/MEhUJ1OoUz9thgK.wQweJuyxaK3H3UYT5kdzu3Yige1t3K1YvYa', 'Isaac Santiago'),
  ('demo',    '$2b$10$26UyQdgee.MwnyW4czgo8.GoCme1SoXTZ9muDLsa/DPPkWrN4/r5i', 'Demo User');

-- Built-in categories (user_id NULL), ids 1-9
INSERT INTO categories (name, color) VALUES
  ('Food & Dining', '#e07a5f'),
  ('Groceries', '#81b29a'),
  ('Transportation', '#3d5a80'),
  ('Housing & Utilities', '#6d597a'),
  ('Entertainment', '#f2cc8f'),
  ('Shopping', '#e56b6f'),
  ('Health & Fitness', '#2a9d8f'),
  ('Education', '#457b9d'),
  ('Other', '#8d99ae');

-- Custom categories: id 10 belongs to isaac_s, id 11 to demo
INSERT INTO categories (user_id, name, color) VALUES
  (1, 'Subscriptions', '#7b2cbf'),
  (2, 'Pet supplies', '#bc6c25');

INSERT INTO expenses (user_id, category_id, amount, expense_date, description)
SELECT user_id, category_id, amount, expense_date, description
FROM (
  SELECT s.user_id, s.category_id, s.amount, s.description,
         (date_trunc('month', CURRENT_DATE) - make_interval(months => s.months_ago))::date + (s.day - 1) AS expense_date
  FROM (VALUES
    -- isaac_s, three months ago
    (1, 4, 650.00, 3, 1, 'Rent share'),
    (1, 5, 15.45, 3, 1, 'Movie tickets'),
    (1, 10, 11.99, 3, 3, 'Spotify'),
    (1, 7, 21.21, 3, 4, 'Swim goggles'),
    (1, 2, 42.16, 3, 4, 'Trader Joe''s'),
    (1, 5, 21.29, 3, 4, 'Bowling'),
    (1, 4, 55.00, 3, 5, 'Internet'),
    (1, 4, 40.00, 3, 8, 'Phone bill'),
    (1, 1, 10.09, 3, 11, 'Late-night tacos'),
    (1, 4, 47.98, 3, 12, 'Electric bill'),
    (1, 7, 30.00, 3, 13, 'Physical therapy copay'),
    (1, 8, 27.67, 3, 13, 'Online course'),
    (1, 6, 41.06, 3, 14, 'Target run'),
    (1, 5, 12.24, 3, 15, 'Mini golf'),
    (1, 7, 16.61, 3, 16, 'Pharmacy'),
    (1, 7, 38.65, 3, 16, 'Protein powder'),
    (1, 8, 37.20, 3, 17, 'Cert practice exam'),
    (1, 5, 16.34, 3, 17, 'Steam game'),
    (1, 1, 6.42, 3, 18, 'Smoothie'),
    (1, 8, 21.59, 3, 19, 'Calculator'),
    (1, 5, 79.25, 3, 21, 'Snowbowl lift ticket'),
    (1, 2, 27.29, 3, 23, 'Sprouts'),
    (1, 6, 25.53, 3, 25, 'Desk lamp'),
    (1, 7, 6.00, 3, 25, 'Aquaplex pool pass'),
    (1, 1, 9.06, 3, 26, 'Breakfast burrito'),
    (1, 1, 21.09, 3, 27, 'Thai takeout'),
    (1, 2, 39.99, 3, 28, 'Sprouts'),
    -- isaac_s, two months ago
    (1, 4, 650.00, 2, 1, 'Rent share'),
    (1, 10, 11.99, 2, 3, 'Spotify'),
    (1, 4, 55.00, 2, 5, 'Internet'),
    (1, 1, 7.18, 2, 7, 'Bagel and coffee'),
    (1, 4, 40.00, 2, 8, 'Phone bill'),
    (1, 3, 13.51, 2, 10, 'Car wash'),
    (1, 7, 28.56, 2, 10, 'Protein powder'),
    (1, 2, 48.61, 2, 11, 'Safeway run'),
    (1, 5, 13.08, 2, 11, 'Mini golf'),
    (1, 4, 61.74, 2, 12, 'Electric bill'),
    (1, 1, 9.65, 2, 14, 'Chipotle'),
    (1, 3, 40.98, 2, 15, 'Gas'),
    (1, 6, 19.33, 2, 16, 'Phone case'),
    (1, 2, 35.78, 2, 16, 'Sprouts'),
    (1, 8, 25.33, 2, 16, 'Cert practice exam'),
    (1, 2, 76.12, 2, 16, 'Walmart groceries'),
    (1, 3, 15.13, 2, 16, 'Lyft downtown'),
    (1, 1, 20.00, 2, 17, 'Dining hall swipe top-up'),
    (1, 5, 21.98, 2, 18, 'Movie tickets'),
    (1, 8, 17.32, 2, 18, 'Online course'),
    (1, 7, 23.04, 2, 21, 'Swim goggles'),
    (1, 1, 24.97, 2, 22, 'Pizza night'),
    (1, 6, 24.07, 2, 23, 'Desk lamp'),
    (1, 3, 26.16, 2, 26, 'Uber to airport'),
    (1, 9, 22.64, 2, 27, 'Donation'),
    (1, 3, 40.00, 2, 27, 'Parking permit'),
    (1, 7, 136.37, 2, 28, 'Race registration'),
    -- isaac_s, last month
    (1, 4, 650.00, 1, 1, 'Rent share'),
    (1, 1, 15.75, 1, 1, 'Thai takeout'),
    (1, 2, 54.34, 1, 1, 'Walmart groceries'),
    (1, 2, 31.60, 1, 2, 'Trader Joe''s'),
    (1, 10, 11.99, 1, 3, 'Spotify'),
    (1, 3, 33.52, 1, 3, 'Gas'),
    (1, 2, 30.41, 1, 4, 'Safeway run'),
    (1, 3, 13.00, 1, 4, 'Lyft downtown'),
    (1, 4, 55.00, 1, 5, 'Internet'),
    (1, 3, 28.02, 1, 5, 'Uber to airport'),
    (1, 1, 15.66, 1, 6, 'Thai takeout'),
    (1, 1, 21.45, 1, 6, 'Pho with friends'),
    (1, 5, 20.73, 1, 6, 'Bowling'),
    (1, 2, 36.24, 1, 6, 'Fry''s'),
    (1, 1, 11.33, 1, 7, 'Late-night tacos'),
    (1, 4, 40.00, 1, 8, 'Phone bill'),
    (1, 1, 6.64, 1, 8, 'Coffee at Macy''s'),
    (1, 7, 6.00, 1, 9, 'Aquaplex pool pass'),
    (1, 2, 72.32, 1, 11, 'Walmart groceries'),
    (1, 2, 31.39, 1, 11, 'Trader Joe''s'),
    (1, 4, 54.76, 1, 12, 'Electric bill'),
    (1, 5, 12.31, 1, 12, 'Movie tickets'),
    (1, 3, 42.66, 1, 14, 'Bike tune-up'),
    (1, 1, 18.56, 1, 14, 'Pizza night'),
    (1, 2, 35.75, 1, 16, 'Fry''s'),
    (1, 2, 72.88, 1, 16, 'Costco split'),
    (1, 8, 25.00, 1, 17, 'Lab fee'),
    (1, 1, 12.40, 1, 19, 'Chipotle'),
    (1, 3, 36.10, 1, 22, 'Gas'),
    (1, 5, 18.50, 1, 24, 'Movie tickets'),
    (1, 1, 22.80, 1, 26, 'Wings for game night'),
    (1, 10, 9.99, 1, 27, 'iCloud storage'),
    -- isaac_s, this month (only days up to today are inserted)
    (1, 4, 650.00, 0, 1, 'Rent share'),
    (1, 1, 8.25, 0, 1, 'Bagel and coffee'),
    (1, 2, 58.12, 0, 1, 'Walmart groceries'),
    (1, 2, 29.84, 0, 2, 'Trader Joe''s'),
    (1, 10, 11.99, 0, 3, 'Spotify'),
    (1, 3, 38.20, 0, 3, 'Gas'),
    (1, 4, 55.00, 0, 5, 'Internet'),
    (1, 1, 16.40, 0, 5, 'Thai takeout'),
    (1, 5, 22.00, 0, 6, 'Bowling'),
    (1, 2, 44.67, 0, 7, 'Safeway run'),
    (1, 4, 40.00, 0, 8, 'Phone bill'),
    (1, 1, 10.85, 0, 8, 'Late-night tacos'),
    (1, 7, 6.00, 0, 9, 'Aquaplex pool pass'),
    (1, 3, 14.25, 0, 10, 'Lyft downtown'),
    (1, 10, 15.49, 0, 11, 'Netflix'),
    (1, 2, 67.90, 0, 12, 'Costco split'),
    (1, 4, 58.31, 0, 12, 'Electric bill'),
    (1, 1, 19.75, 0, 13, 'Pizza night'),
    (1, 8, 32.50, 0, 14, 'Cert practice exam'),
    (1, 6, 27.48, 0, 15, 'Target run'),
    (1, 2, 38.06, 0, 16, 'Fry''s'),
    (1, 1, 14.20, 0, 17, 'Chipotle'),
    (1, 5, 13.50, 0, 18, 'Movie tickets'),
    (1, 3, 41.30, 0, 19, 'Gas'),
    (1, 7, 24.99, 0, 20, 'Protein powder'),
    (1, 2, 52.63, 0, 21, 'Walmart groceries'),
    (1, 1, 21.60, 0, 22, 'Wings for game night'),
    (1, 1, 24.30, 0, 23, 'Birthday dinner'),
    (1, 6, 45.99, 0, 24, 'Running shoes'),
    (1, 2, 36.48, 0, 25, 'Sprouts'),
    (1, 3, 28.75, 0, 26, 'Uber to airport'),
    (1, 10, 9.99, 0, 27, 'iCloud storage'),
    (1, 1, 9.40, 0, 28, 'Smoothie'),
    -- demo, two months ago
    (2, 4, 650.00, 2, 1, 'Rent share'),
    (2, 1, 6.09, 2, 1, 'Breakfast burrito'),
    (2, 5, 11.99, 2, 3, 'Spotify'),
    (2, 1, 13.97, 2, 3, 'Pho with friends'),
    (2, 3, 46.76, 2, 4, 'Bike tune-up'),
    (2, 1, 18.61, 2, 4, 'Thai takeout'),
    (2, 4, 55.00, 2, 5, 'Internet'),
    (2, 3, 10.88, 2, 7, 'Lyft downtown'),
    (2, 4, 40.00, 2, 8, 'Phone bill'),
    (2, 1, 20.00, 2, 9, 'Dining hall swipe top-up'),
    (2, 4, 59.20, 2, 12, 'Electric bill'),
    (2, 6, 44.07, 2, 12, 'Amazon order'),
    (2, 1, 15.54, 2, 14, 'Wings for game night'),
    (2, 1, 8.58, 2, 18, 'Late-night tacos'),
    (2, 8, 21.22, 2, 28, 'Online course'),
    -- demo, last month
    (2, 4, 650.00, 1, 1, 'Rent share'),
    (2, 5, 11.99, 1, 3, 'Spotify'),
    (2, 1, 20.00, 1, 4, 'Dining hall swipe top-up'),
    (2, 4, 55.00, 1, 5, 'Internet'),
    (2, 4, 40.00, 1, 8, 'Phone bill'),
    (2, 11, 32.99, 1, 9, 'Dog food'),
    (2, 6, 71.99, 1, 10, 'Headphones'),
    (2, 3, 12.24, 1, 11, 'Lyft downtown'),
    (2, 3, 39.76, 1, 11, 'Gas'),
    (2, 4, 68.40, 1, 12, 'Electric bill'),
    (2, 1, 7.82, 1, 12, 'Smoothie'),
    (2, 7, 131.67, 1, 12, 'Race registration'),
    (2, 7, 19.82, 1, 14, 'Pharmacy'),
    (2, 5, 23.10, 1, 21, 'Movie tickets'),
    (2, 7, 30.00, 1, 22, 'Physical therapy copay'),
    (2, 7, 40.50, 1, 28, 'Protein powder'),
    -- demo, this month
    (2, 4, 650.00, 0, 1, 'Rent share'),
    (2, 6, 98.11, 0, 2, 'Running shoes'),
    (2, 5, 87.20, 0, 2, 'Snowbowl lift ticket'),
    (2, 5, 11.99, 0, 3, 'Spotify'),
    (2, 7, 30.00, 0, 3, 'Physical therapy copay'),
    (2, 1, 21.32, 0, 4, 'Pizza night'),
    (2, 11, 18.50, 0, 4, 'Chew toys'),
    (2, 4, 55.00, 0, 5, 'Internet'),
    (2, 4, 40.00, 0, 8, 'Phone bill'),
    (2, 6, 45.86, 0, 8, 'Hoodie'),
    (2, 1, 11.25, 0, 8, 'Late-night tacos'),
    (2, 1, 7.51, 0, 10, 'Bagel and coffee'),
    (2, 4, 53.56, 0, 12, 'Electric bill'),
    (2, 7, 6.00, 0, 13, 'Aquaplex pool pass'),
    (2, 2, 77.71, 0, 14, 'Walmart groceries'),
    (2, 1, 13.83, 0, 14, 'Pho with friends')
  ) AS s(user_id, category_id, amount, months_ago, day, description)
) AS dated
WHERE expense_date <= CURRENT_DATE
ORDER BY expense_date, user_id;

-- Monthly budgets (Phase 2)
INSERT INTO budgets (user_id, category_id, monthly_limit) VALUES
  (1, 1, 110.00),    -- Food & Dining
  (1, 2, 350.00),    -- Groceries
  (1, 3, 175.00),    -- Transportation
  (1, 5, 60.00),     -- Entertainment
  (1, 10, 40.00),    -- Subscriptions (custom)
  (2, 1, 80.00);     -- demo: Food & Dining
