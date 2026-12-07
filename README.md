# Hadiya HRMS

Run the Admin, Public, and Employee portals locally on Windows. Follow [Fresh install](#fresh-install) to set up a new instance or [Move an existing installation](#move-an-existing-installation) to keep your accounts and HR records.

## Prepare the new PC

1. Install Git for Windows, Node.js 24 LTS (which includes npm), and XAMPP for Windows. [Git](https://git-scm.com/download/win) · [Node.js](https://nodejs.org/en/download) · [XAMPP](https://www.apachefriends.org/download.html)
2. Open PowerShell in the folder where you want to keep the project. Clone the repository and install the dependencies for the backend and all three portals.

   ```powershell
   git clone https://github.com/besufekadermias/HRMS-F.git
   Set-Location HRMS-F
   npm.cmd run install:all
   ```

   If GitHub prompts you to sign in, use an account with access to the repository.

3. In **XAMPP Control Panel**, start **MySQL**. XAMPP uses this label for its MariaDB service.

### Database settings

HRMS uses the settings below by default. With a standard local XAMPP installation, these defaults are enough. If you use a different database name, port, username, or password, create `server/.env` and adjust the values for this PC.

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=hrms_hadiya_db
```

## Fresh install

1. Use an unused database name. If `hrms_hadiya_db` already exists on this PC, set `DB_NAME` in `server/.env` to a new name such as `hrms_hadiya_local`.
2. Run the migration from the project folder. It creates the database and tables and initializes `server/data/store.json`.

   ```powershell
   npm.cmd run migrate
   ```

3. Create the first admin. In the PowerShell credential prompt, enter the admin email as the username and choose a password of at least eight characters.

   ```powershell
   $firstAdmin = Get-Credential -Message 'Enter the first HRMS admin email and a new password'
   if ($firstAdmin) {
       $env:HRMS_INITIAL_ADMIN_EMAIL = $firstAdmin.UserName
       $env:HRMS_INITIAL_ADMIN_PASSWORD = $firstAdmin.GetNetworkCredential().Password
       try {
           npm.cmd run setup:admin
       } finally {
           Remove-Item Env:HRMS_INITIAL_ADMIN_EMAIL, Env:HRMS_INITIAL_ADMIN_PASSWORD
           Remove-Variable firstAdmin
       }
   }
   ```

4. Start the app and sign in to the Admin portal with the account you just created. [Start and verify](#start-and-verify)

## Move an existing installation

Take two backups from the same installation. The `server/data/` folder holds the local HR store, including employee records, settings, and application files stored by HRMS. The MariaDB export holds the database tables, including admin and applicant accounts.

### On the old PC

1. Stop the HRMS backend with **Ctrl+C**. Keep **MySQL** running while you make both backups.
2. Copy the entire `server/data/` folder to a private backup location. Check that the copy includes `store.json`.
3. Start **Apache** in XAMPP and open phpMyAdmin. Select the database named by `DB_NAME` in the old project's `server/.env`. If you use the defaults, select `hrms_hadiya_db`. [phpMyAdmin](http://localhost/phpmyadmin/)
4. Open **Export**, choose **Custom** and **SQL**, and export all tables with both structure and data. Leave **Add CREATE DATABASE / USE statement** unchecked. Click **Export** and save the `.sql` file outside the project folder.
5. Transfer both backups privately. Keep the data folder, SQL export, and `.env` files out of Git.

### On the new PC

1. Complete [Prepare the new PC](#prepare-the-new-pc). Keep the backend stopped until both backups are restored. Recreate any custom `server/.env` settings using this PC's database connection details.
2. Start **Apache** in XAMPP and open phpMyAdmin. Create an empty database with the configured `DB_NAME` and choose the `utf8mb4_unicode_ci` collation. If that name is already in use, choose a new one and update `server/.env`. [phpMyAdmin](http://localhost/phpmyadmin/)
3. Select the empty database, open **Import**, choose your `.sql` file, and click **Import**. Wait for the success message.
4. If the new project already has a `server/data/` folder, move it to a separate backup location first. Copy the backed-up `data` folder into the new project's `server` folder and confirm the restored store is at `server/data/store.json`.
5. From the project folder, run the migration to update the restored database.

   ```powershell
   npm.cmd run migrate
   ```

6. Start the app and sign in again with your existing accounts. Check a few employee records and an existing application or attachment before retiring the old installation. [Start and verify](#start-and-verify)

## Start and verify

1. Make sure **MySQL** is running in XAMPP. From the project folder, start the backend and leave its PowerShell terminal open.

   ```powershell
   npm.cmd start
   ```

2. Check that the backend reports `"status": "ok"` and the database check shows `"connected": true` for the database you configured. [Backend health](http://localhost:3000/health) · [Database health](http://localhost:3000/api/health/db)
3. Run each portal command in its own PowerShell terminal from the project folder. Open the portals using `localhost` so sign-in cookies work across the portals and backend.

   | Portal | PowerShell command | Browser |
   | --- | --- | --- |
   | Admin | `npm.cmd --prefix admin run dev -- --port 5173 --strictPort` | [localhost:5173](http://localhost:5173) |
   | Public | `npm.cmd --prefix client run dev -- --port 5174 --strictPort` | [localhost:5174](http://localhost:5174) |
   | Employee | `npm.cmd --prefix employee run dev -- --strictPort` | [localhost:5175](http://localhost:5175) |

For later sessions, start XAMPP MySQL and repeat the startup commands above.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Migration or database health check shows a connection error | Start XAMPP MySQL and check the host and port in `server/.env` if you customized them. |
| MariaDB reports `ER_ACCESS_DENIED_ERROR` | Match `DB_USER` and `DB_PASSWORD` in `server/.env` to the MariaDB account on this PC. |
| A portal cannot reach the backend | Check that `npm.cmd start` is running. If you changed the backend port, set `VITE_API_URL` in each portal's `.env` to `http://localhost:<port>/api`, then restart the portal terminals. |
| Records or accounts are missing after a move | Check that the database health page shows the database you imported and that the restored `store.json` is in `server/data/`. Applicants whose accounts were created in the older browser-only version need to register again. |
