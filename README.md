# Absensi Mahija

Sistem absensi sederhana berbasis GPS untuk kantor kecil (5–15 karyawan).
Terdiri dari tiga bagian:

| Folder      | Aplikasi                | Stack                                   |
|-------------|-------------------------|-----------------------------------------|
| `backend/`  | REST API + business logic | Node.js, Express, googleapis, JWT, bcrypt |
| `admin/`    | Dashboard admin (web)   | React, Vite, Tailwind CSS               |
| `mobile/`   | Aplikasi karyawan       | Expo (React Native), NativeWind         |

**Google Sheets adalah database.** Semua baca/tulis data **wajib** lewat backend —
kredensial Google Sheets tidak pernah ada di web/mobile.

```
┌──────────┐      ┌──────────┐       ┌─────────────────┐      ┌───────────────┐
│  Mobile  │      │  Admin   │       │                 │      │               │
│ (Expo)   │─────▶│  Backend │─────▶ │  Google Sheets  │
│  Web     │ HTTPS│ Express  │ Sheets│  (5 tabs)       │
└──────────┘      └──────────┘  API  └─────────────────┘
   employee          admin            Employees, Offices,
   JWT               JWT              Attendance, Settings, AuditLog
```

## Arsitektur & alur absensi GPS

1. Karyawan menekan **Check-in/Check-out** di mobile app.
2. App mengambil `latitude`, `longitude`, `gps_accuracy` (expo-location).
3. Backend menghitung jarak ke titik kantor dengan **Haversine formula**.
4. Absensi **valid** jika `jarak ≤ radius_kantor` **dan** `gps_accuracy ≤ batas`.
   Validasi ini **selalu** di backend, bukan frontend.
5. Backend menentukan status (`Hadir` / `Terlambat` / `Belum Check-out` /
   `Pulang Cepat`) lalu menyimpan ke sheet `Attendance`.

Default: radius **30 m**, akurasi maks **50 m**, jam kerja **09:00–17:00**,
toleransi terlambat **15 menit**, timezone **Asia/Jakarta**.

## Cara menjalankan (urutan)

### 1) Backend (wajib pertama)
```bash
cd backend
cp .env.example .env        # isi JWT_SECRET, GOOGLE_SHEETS_SPREADSHEET_ID, service account
npm install
npm run bootstrap           # buat 5 tab + header + data awal (admin & contoh karyawan)
npm run dev                 # http://localhost:4000
```
Lihat [backend/README.md](backend/README.md) untuk setup Google service account.

Login awal: `admin@mahija.test` / `Admin#12345` (admin),
`budi@mahija.test` / `Employee#12345` (karyawan).

### 2) Admin web
```bash
cd admin
npm install
npm run dev                 # http://localhost:5173 (proxy /api -> :4000)
```

### 3) Mobile
```bash
cd mobile
npm install
npx expo start              # tekan 'a' (Android) / 'i' (iOS) / scan QR (Expo Go)
```
Lihat [mobile/README.md](mobile/README.md) untuk mengarahkan app ke backend
(emulator vs perangkat fisik).

## Struktur Google Sheets

5 tab dibuat otomatis oleh `npm run bootstrap`:

- **Employees** — `employee_id, name, email, phone, password_hash, role, status, office_id, created_at, updated_at`
- **Offices** — `office_id, office_name, latitude, longitude, radius_meter, timezone, created_at, updated_at`
- **Attendance** — `attendance_id, employee_id, employee_name, office_id, local_date, check_in_*, check_out_*, work_duration_minutes, status, notes, created_at, updated_at`
- **Settings** — `setting_key, setting_value, description, updated_at`
- **AuditLog** — `log_id, actor_user_id, actor_name, action, target_type, target_id, old_value, new_value, notes, created_at`

## Keamanan

- Kredensial Google Sheets hanya di backend (`.env` / service account), tidak di klien.
- Autentikasi JWT + password di-hash bcrypt.
- **Role-based access**: karyawan hanya bisa membaca datanya sendiri (id diambil
  dari token, bukan dari request); admin membaca semua.
- Perubahan penting (check-in/out, buat/ubah karyawan, ubah kantor, koreksi
  manual) dicatat di **AuditLog**.
- Rate-limit pada endpoint login, `helmet`, CORS terbatas via env.

## Catatan teknis

- Path proyek ini mengandung spasi ("Absensi Mahija"). `mobile/metro.config.js`
  mengoverride `cliCommand` NativeWind dengan path relatif agar Tailwind tetap
  ter-compile (default-nya memecah path pada spasi).
