# Absensi Mahija — Backend API

Node.js + Express API for a small-office (5–15 people) GPS attendance system.
**Google Sheets is the database; all reads/writes go through this backend.**
Credentials never reach the frontend/mobile clients.

## Stack

- Express 4 (REST API, JSON envelope `{ success, message, data }`)
- `googleapis` (Sheets v4) via a service account
- JWT auth (`jsonwebtoken`) + `bcryptjs` password hashing
- `luxon` for timezone-aware attendance rules (default `Asia/Jakarta`)
- `zod` request validation, `helmet`, CORS, rate-limiting on login

## 1. Create the Google Sheet + service account

1. Create a new Google Spreadsheet. Copy its **ID** from the URL
   (`https://docs.google.com/spreadsheets/d/<THIS_PART>/edit`).
2. In Google Cloud Console: create a project → enable **Google Sheets API**.
3. Create a **Service Account**, then create a **JSON key**. Download it.
4. **Share the spreadsheet** with the service account's email
   (`...@...gserviceaccount.com`) as **Editor**.

## 2. Configure environment

```bash
cp .env.example .env
```

Fill in:
- `JWT_SECRET` — long random string.
- `GOOGLE_SHEETS_SPREADSHEET_ID` — the sheet ID from step 1.
- Either `GOOGLE_SERVICE_ACCOUNT_JSON` (paste the whole JSON on one line) **or**
  `GOOGLE_SERVICE_ACCOUNT_KEY_FILE` (path to the downloaded key, e.g. `./service-account.json`).

## 3. Install + bootstrap

```bash
npm install
npm run bootstrap   # creates the 5 tabs, headers, default office, settings & seed users
npm run dev         # http://localhost:4000
```

Seeded logins (change in production via `.env`):

| Role     | Email               | Password         |
|----------|---------------------|------------------|
| Admin    | admin@mahija.test   | `Admin#12345`    |
| Employee | budi@mahija.test    | `Employee#12345` |
| Employee | siti@mahija.test    | `Employee#12345` |

> The seeded office uses Jakarta (Monas) coordinates. Update it from the admin
> **Office Settings** page (or the `Offices` sheet) to your real location.

## API surface

All routes are under `/api`. Auth uses `Authorization: Bearer <token>`.

| Method | Path                                   | Role          |
|--------|----------------------------------------|---------------|
| POST   | `/api/auth/login`                      | public        |
| POST   | `/api/auth/logout`                     | any           |
| GET    | `/api/auth/me`                         | any           |
| GET    | `/api/employee/profile`                | employee/admin|
| GET    | `/api/employee/attendance/today`       | employee/admin|
| GET    | `/api/employee/attendance/history`     | employee/admin|
| POST   | `/api/employee/attendance/check-in`    | employee/admin|
| POST   | `/api/employee/attendance/check-out`   | employee/admin|
| GET    | `/api/admin/dashboard`                 | admin         |
| GET    | `/api/admin/employees`                 | admin         |
| POST   | `/api/admin/employees`                 | admin         |
| GET    | `/api/admin/employees/:id`             | admin         |
| PUT    | `/api/admin/employees/:id`             | admin         |
| GET    | `/api/admin/attendance`                | admin         |
| GET    | `/api/admin/attendance/export`         | admin (CSV)   |
| PUT    | `/api/admin/attendance/:id/correction` | admin         |
| GET    | `/api/admin/offices`                   | admin         |
| PUT    | `/api/admin/offices/:id`               | admin         |
| GET    | `/api/admin/audit-logs`                | admin         |

### Check-in / check-out body

```json
{ "latitude": -6.175392, "longitude": 106.827153, "gps_accuracy": 12.5 }
```

## Attendance rules (enforced server-side)

- One check-in per local day; cannot check-out without check-in; cannot check-out twice.
- Location is validated on the backend: distance (Haversine) ≤ office `radius_meter`
  **and** `gps_accuracy` ≤ `max_gps_accuracy_meter`.
- Status: `Terlambat` (check-in past start+tolerance), `Belum Check-out`,
  `Pulang Cepat` (check-out before work end), otherwise `Hadir`.
- Defaults: radius 30 m, max accuracy 50 m, work 09:00–17:00, tolerance 15 min,
  timezone `Asia/Jakarta`. Editable in the `Settings` sheet / admin UI.

## Security notes

- Service-account credentials live only in backend env vars.
- Role-based access: employees can only read **their own** data (the API derives
  the employee id from the JWT, never from the request body).
- Admin actions (create/update employee, office change, manual correction,
  check-in/out) are written to the `AuditLog` sheet.
