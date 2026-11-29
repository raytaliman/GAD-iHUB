# GAD-iHUB Database Scripts & Migrations Guide

This directory contains the database SQL scripts for the DOST Region 1 GAD Innovation Hub (CSF iHub) platform.

---

## ⚠️ Important Safety Notice

| Script Type | Risk Level | Description |
| :--- | :--- | :--- |
| **Incremental Updates** (`update_*.sql`, `migrations/01_*.sql`, `migrations/02_*.sql`, `migrations/03_*.sql`) | 🟢 **SAFE (Non-Destructive)** | **Safe for existing databases.** Never drops tables or wipes visitor data. Only adds columns or adjusts security policies with `IF NOT EXISTS`. |
| **Initial Setup** (`migrations/setup.sql`, `init.sql`) | 🔴 **DESTRUCTIVE (Wipes All Data)** | **For brand new installations or clean resets ONLY.** Contains `DROP TABLE IF EXISTS ... CASCADE` which will permanently delete all registrations, evaluations, and users. |

---

## 📁 SQL Files Breakdown

### 1. Incremental Update Scripts (SAFE for Existing Databases)

If you already have visitors, registrations, or evaluation data in Supabase, **DO NOT run `setup.sql`**. Instead, run one of the safe scripts below:

* **[`migrations/03_update_all_incremental_safe.sql`](file:///c:/Users/ITSM-Dev/Documents/GitHub/GAD-iHUB/database/migrations/03_update_all_incremental_safe.sql)** *(Recommended)*:
  * **Master update script** combining all recent enhancements into a single query.
  * Adds `time_out` (departure tracking) and profile fields to `public.registrations`.
  * Enables full RLS policies (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) on `public.form_parts` and `public.questions` so admins can dynamically create/edit sections and criteria.
  * Re-applies safe permissions.
  * **Zero existing records will be deleted.**

* **[`migrations/01_update_visitor_departure_tracking.sql`](file:///c:/Users/ITSM-Dev/Documents/GitHub/GAD-iHUB/database/migrations/01_update_visitor_departure_tracking.sql)**:
  * Related Commit: `479a8b84d51f53de512e4f642c9f20a85b45a18e`
  * Adds `time_out timestamptz` to `public.registrations` for tracking visitor departures and duration of stay.

* **[`migrations/02_update_form_management_rls.sql`](file:///c:/Users/ITSM-Dev/Documents/GitHub/GAD-iHUB/database/migrations/02_update_form_management_rls.sql)**:
  * Related Commit: `37e10d655d51528d7f79c9098a4f367f9732d4d8`
  * Sets up Row Level Security (RLS) policies for `form_parts` and `questions` to enable custom evaluation sections, reordering, and criteria editing in the Microsoft Forms-style manager.

* **[`update_schema.sql`](file:///c:/Users/ITSM-Dev/Documents/GitHub/GAD-iHUB/database/update_schema.sql)**:
  * Root safe update file, identical in function to `03_update_all_incremental_safe.sql`.

---

### 2. Full Setup Scripts (DESTRUCTIVE – Fresh Installations Only)

* **[`migrations/setup.sql`](file:///c:/Users/ITSM-Dev/Documents/GitHub/GAD-iHUB/database/migrations/setup.sql)**:
  * Wipes all existing tables (`DROP TABLE IF EXISTS ... CASCADE`).
  * Re-creates the entire schema from scratch (tables, indexes, constraints, RLS policies, default admin accounts, and 10 dummy responses).
  * **Run ONLY when initializing an empty database project.**

* **[`init.sql`](file:///c:/Users/ITSM-Dev/Documents/GitHub/GAD-iHUB/database/init.sql)**:
  * Docker / local Postgres initialization entrypoint that calls `setup.sql`.

* **[`seed_test_data.sql`](file:///c:/Users/ITSM-Dev/Documents/GitHub/GAD-iHUB/database/seed_test_data.sql)**:
  * Inserts dummy test registrations and evaluations for local testing.

---

## 🚀 How to Run in Supabase SQL Editor

1. Open your **Supabase Dashboard** (`https://supabase.com/dashboard/project/<your-project-id>`).
2. Navigate to the **SQL Editor** tab from the left sidebar.
3. Click **New query**.
4. Copy and paste the contents of **[`database/migrations/03_update_all_incremental_safe.sql`](file:///c:/Users/ITSM-Dev/Documents/GitHub/GAD-iHUB/database/migrations/03_update_all_incremental_safe.sql)**.
5. Click **Run** (or press `Ctrl` + `Enter`).
6. You should see a success message in the results pane:
   ```text
   ====================================================================
   Incremental safe update applied successfully!
   All tables, columns, RLS policies, and permissions are up to date.
   Zero existing records were deleted.
   ====================================================================
   ```
