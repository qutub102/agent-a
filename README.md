# APM AI Data Agent

A full-stack **Application Portfolio Management (APM) AI Data Agent** built with **Node.js / Express**, **React + Vite**, **Microsoft SQL Server**, and **OpenAI (`gpt-4o-mini`)**.

Instead of static intent matching, the agent dynamically generates and executes read-only T-SQL queries (with deterministic RBAC and row-level ownership enforcement) to answer questions in a natural, human-friendly way—formatting multi-item results as clean Markdown tables and never exposing raw database column names.

---

## Project Structure

- `database_schema_documentation.md` — Reference schema for all 7 SQL Server tables.
- `sql/01_create_tables.sql` — SQL Server `CREATE TABLE` DDL script for `apm_db`.
- `sql/02_seed_sample_data.sql` — Realistic sample data covering all 3 personas, Draft/Submitted statuses, missing fields, implementation partners, and verifications.
- `backend/` — Express API + OpenAI `gpt-4o-mini` dynamic SQL agent + `sqlGuard` RBAC/row-level scoping.
- `frontend/` — React chat UI with persona switcher, live DB/OpenAI health indicator, Markdown table rendering, and dynamic SQL inspector.

---

## 1. Setup SQL Server Database

1. Open **SQL Server Management Studio (SSMS)** or Azure Data Studio connected to your local SQL Server instance.
2. Run `sql/01_create_tables.sql` to create `apm_db` and all 7 tables:
   - `roles` (`APM_Admin`, `Application_Portfolio_Manager`, `IT_Head`)
   - `users`
   - `application_form_details`
   - `application_implementation_partners`
   - `application_verifications`
   - `application_documents`
   - `api_inventory_upload`
   - `business_department`
3. *(Optional for testing)* Run `sql/02_seed_sample_data.sql` to populate sample users, departments, applications, partners, documents, and verification records. (If upgrading an existing database created from an older script, run `sql/03_update_schema_and_values.sql` and `sql/04_add_business_department.sql`.)

---

## 2. Configure `backend/.env`

Edit `backend/.env` (created from `backend/.env.example`) and provide your local SQL Server credentials and OpenAI API key:

```env
PORT=5000
CORS_ORIGIN=http://localhost:5173

OPENAI_API_KEY=sk-...your-key...
OPENAI_MODEL=gpt-4o-mini

# Local SQL Server
DB_SERVER=localhost
DB_PORT=1433
DB_DATABASE=apm_db
DB_USER=sa
DB_PASSWORD=YourStrongPassword123!
DB_ENCRYPT=false
DB_TRUST_SERVER_CERTIFICATE=true
DB_AUTH_TYPE=default
DB_DOMAIN=
```

> **Note for named instances (e.g. `SQLEXPRESS`)**: Set `DB_SERVER=localhost\SQLEXPRESS` and leave `DB_PORT=` blank. Make sure TCP/IP is enabled in SQL Server Configuration Manager and SQL Server Browser is running.

---

## 3. Run Backend & Frontend

```powershell
# Terminal 1 — Backend
cd backend
npm install
npm run dev

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Role-Based Access Control (RBAC)

| Role | Applications (`application_form_details`) | Partners / Docs / API Uploads | Verifications (`application_verifications`) |
| --- | --- | --- | --- |
| `APM_Admin` | All applications | All records | Full access |
| `IT_Head` | All applications | All records | **Blocked** |
| `Application_Portfolio_Manager` | **Owned applications only** (matched by `owner_email` or `application_business_owners`) | **Owned applications only** | **Blocked** |

RBAC and read-only SQL validation are enforced deterministically in `backend/src/security/sqlGuard.js` before any query reaches SQL Server.
