# Pocket Ledger: Expense Tracker Application

A PERN-stack (**P**ostgreSQL, **E**xpress.js, **R**eact, **N**ode.js) web app for logging, categorizing and analyzing personal expenses. CS 312 group project (solo team), built by Isaac Santiago.

**Status: Phase 2 complete.** Phase 1 delivered accounts, expense CRUD, categories and filtering. Phase 2 adds the monthly summary page, Recharts charts with click-to-filter drill-down, category budgets with warnings, custom categories, keyword search and CSV export.

![Monthly summary](docs/screenshots/phase2/1_summary.png)

## Features

| Feature | Details |
|---|---|
| Accounts (Phase 1) | Sign up (unique, case-insensitive username; bcrypt-hashed password), sign in, sign out; the session survives a refresh |
| Expense CRUD (Phase 1) | Add, edit inline and delete expenses; validated in React **and** on the server (amount > 0 with 2 decimals, real dates, no future dates) |
| Filter and sort (Phase 1) | Category filter, 4 sort orders, month navigation |
| **Monthly summary** (Phase 2) | Total, count, average per day, largest expense, and a comparison with last month. A month still in progress is compared with the same days of last month. Category table with share and change. |
| **Charts and drill-down** (Phase 2) | Donut chart by category and a bar chart of daily totals with the daily average (Recharts). Clicking a slice, a day's column or a category name opens the matching expenses. |
| **Budgets** (Phase 2) | A monthly limit per category. Progress bars turn amber at 80% and red when over; the dashboard lists any budget that needs attention. |
| **Custom categories** (Phase 2) | Add, rename, recolor and delete your own categories. Deleting one moves its expenses to "Other" in a transaction. Other users can't see or use them. |
| **Search and CSV export** (Phase 2) | Keyword search over descriptions in all months (debounced; `%` and `_` are literal). Export the current list as CSV, with protection against spreadsheet formula injection. |
| Responsive | Bootstrap 5; every page works at phone width |

## Tech and structure

```
client/   React 19 + Vite, React Router, Axios, Recharts      http://localhost:5173
  src/pages/       SignIn, SignUp, Dashboard, Summary, Budgets, Categories
  src/components/  NavBar, MonthNav, ExpenseForm, ExpenseList, SummaryCards, BudgetBar,
                   CategoryOptions, charts/CategoryDonut, charts/DailyBars
  src/csv.js       CSV export
server/   Express 5 JSON API, express-session, bcryptjs, pg     http://localhost:8000
  routes/          auth, expenses, categories, budgets, summary (one file per feature)
  db/schema.sql    users, categories, expenses, budgets
  db/seed.sql      2 demo users, 4 months of expenses (dated relative to today), budgets
```

### Database

| Table | Key columns |
|---|---|
| `users` | `user_id` PK, `username` UNIQUE, `password` (bcrypt), `full_name` |
| `categories` | `category_id` PK, `user_id` FK (NULL = built-in), `name`, `color`; unique index on `(COALESCE(user_id, 0), LOWER(name))` |
| `expenses` | `expense_id` PK, `user_id` FK, `category_id` FK, `amount` NUMERIC(10,2) CHECK > 0, `expense_date` DATE, `description` |
| `budgets` | `budget_id` PK, `user_id` FK, `category_id` FK (ON DELETE CASCADE), `monthly_limit` NUMERIC(10,2); UNIQUE `(user_id, category_id)` |

### API

| Method | Route | Purpose |
|---|---|---|
| POST | `/auth/signup`, `/auth/signin`, `/auth/signout` | Account and session |
| GET | `/auth/me` | Current user (restores the session after a refresh) |
| GET | `/expenses?month=&day=&category_id=&q=&sort=` | The user's expenses with filters and search, plus the list total |
| POST / PUT / DELETE | `/expenses`, `/expenses/:id` | Create, update, delete |
| GET | `/summary?month=YYYY-MM` | Everything the Summary page needs: totals, average per day, comparison, per-category and per-day totals |
| GET / POST / PUT / DELETE | `/categories`, `/categories/:id` | Built-in plus custom categories; only your own can be changed |
| GET | `/budgets?month=YYYY-MM` | Every category with its limit, spending and status (ok, warning, over) |
| PUT / DELETE | `/budgets/:categoryId` | Create or update (upsert), or remove a budget |

## Run it locally

1. **Database.** In pgAdmin, create a database named `ExpenseDB`.
2. **API**
   ```bash
   cd server
   cp .env.example .env     # set PGPASSWORD
   npm install
   npm run db:setup         # creates the tables and demo data (resets the database)
   npm start
   ```
3. **Client** (second terminal)
   ```bash
   cd client
   npm install
   npm run dev              # open http://localhost:5173
   ```

**Demo accounts:** `isaac_s` / `Lumberjack26!` and `demo` / `Demo1234!`

## Screenshots

| Budgets | Categories |
|---|---|
| ![Budgets](docs/screenshots/phase2/5_budgets.png) | ![Categories](docs/screenshots/phase2/7_categories.png) |
| **Drill-down from a chart** | **Search and CSV export** |
| ![Drill-down](docs/screenshots/phase2/2_drilldown_category.png) | ![Search](docs/screenshots/phase2/9_search_export.png) |

Phase-1 screenshots are in `docs/screenshots/`.
