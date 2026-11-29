# Migrations Guide

See [`database/README.md`](../README.md) or [`database/README.me`](../README.me) for full details.

## Quick Summary:
- **`03_update_all_incremental_safe.sql`** -> **RUN THIS** on existing Supabase databases. Safe, non-destructive, does not drop tables or delete rows.
- **`01_update_visitor_departure_tracking.sql`** -> Safe update for commit `479a8b84` (`time_out` column).
- **`02_update_form_management_rls.sql`** -> Safe update for commit `37e10d65` (`form_parts` & `questions` RLS policies).
- **`setup.sql`** -> ⚠️ **DESTRUCTIVE**. Drops and recreates all tables. Only run on an empty database.
