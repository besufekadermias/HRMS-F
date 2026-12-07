<<<<<<< HEAD
# Hadiya HRMS local setup on Windows

Open PowerShell in the folder containing this README. The backend uses Node.js. XAMPP supplies MariaDB, shown as **MySQL** in the XAMPP Control Panel.

## Install dependencies

With Node.js 24 LTS installed, run the following once for the backend and all three portals.

```powershell
npm.cmd run install:all
```

## Create the local database

1. Open **XAMPP Control Panel** and click **Start** next to **MySQL**. The default database port is `3306`.
2. The backend defaults to host `127.0.0.1`, port `3306`, user `root`, an empty password, and database `hrms_hadiya_db`. If those match your local XAMPP settings, go to step 3. To use different settings, create `server/.env` with the values below and edit the lines that differ. If you previously imported the older schema, use a fresh name such as `hrms_hadiya_local` for `DB_NAME` to keep your existing data.

   ```dotenv
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=hrms_hadiya_db
   ```

3. From the project folder, run the migration. It creates the database and tables and imports the existing admin account, departments, vacancies, public services, documents, and news.

   ```powershell
   npm.cmd run migrate
   ```

4. Start the backend and leave that terminal open.

   ```powershell
   npm.cmd start
   ```

5. Open the [database connection check](http://localhost:3000/api/health/db) and look for `"connected": true`. To browse the tables, start **Apache** in XAMPP, open [phpMyAdmin](http://localhost/phpmyadmin/), and select your database.

## Open the portals

Run each command in its own PowerShell terminal from the project folder.

| Portal | Command | Open in your browser |
| --- | --- | --- |
| Admin | `npm.cmd --prefix admin run dev -- --port 5173 --strictPort` | [Admin portal](http://localhost:5173) |
| Public | `npm.cmd --prefix client run dev -- --port 5174 --strictPort` | [Public portal](http://localhost:5174) |
| Employee | `npm.cmd --prefix employee run dev -- --strictPort` | [Employee portal](http://localhost:5175) |

Employee registrations, edits, imports, and deletions in the portal update the MariaDB `employees` table. To bring in employees registered with an older version, run `npm.cmd run migrate` once and restart the backend. Open **hrms_hadiya_db → employees → Browse** in phpMyAdmin to see the records. The portals continue to use `server/data/store.json` for their roster and other HR workflows, including payroll.

## Sign-in after the update

Start XAMPP MySQL before signing in. The backend automatically creates `applicant_accounts` and `portal_sessions` in the configured database. To see a public registration in phpMyAdmin, open **applicant_accounts → Browse**. Applicants who registered in an older browser-only version must register once again.

On an existing database, run `npm.cmd run migrate:admins` from the project folder, then restart the backend. This upgrades the `admin_users` table and imports the account from `server/data/store.json` once. The existing email and password still work. In phpMyAdmin, open **hrms_hadiya_db → admin_users → Browse** to see the email and `password_hash`. The backend reads admin accounts from MariaDB and saves changes made under **My Account → Login & Security** there.

The backend converts existing employee passwords to hashes on startup. Employees use their individual passwords. For a legacy employee without a password, set a temporary password in the admin employee editor. Use the same hostname (for example, `localhost`) for the portals and the backend so the browser can restore the session.
=======
# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
# HRMS-F
>>>>>>> origin/main
