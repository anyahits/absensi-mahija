# Absensi Mahija — Mobile (Employee)

Expo React Native app (Android/iOS) for employees to check-in/out via GPS.
Styled with **NativeWind** (Tailwind for React Native). All data goes through
the backend API — no Google Sheets credentials live here.

## Run

```bash
npm install
npx expo start
```

Then press `a` (Android emulator), `i` (iOS simulator), or scan the QR code
with the **Expo Go** app on a physical device.

## Point the app at your backend

The API base URL is resolved in `src/lib/config.js`:

- **Android emulator** → `http://10.0.2.2:4000` (the emulator's alias for your PC's localhost) — default.
- **iOS simulator** → `http://localhost:4000`.
- **Physical device (Expo Go)** → the emulator alias won't work. Set your PC's
  LAN IP via an env var before starting:

  ```bash
  # PowerShell
  $env:EXPO_PUBLIC_API_BASE_URL="http://192.168.1.10:4000"; npx expo start
  ```

  (Find your IP with `ipconfig`. PC and phone must be on the same Wi-Fi.)

You can also edit `expo.extra.apiBaseUrl` in `app.json`.

## Screens

- **Login** — email/password (employee accounts).
- **Beranda (Home)** — today's status, big Check-in / Check-out button. Grabs
  GPS (`expo-location`) and posts `{ latitude, longitude, gps_accuracy }`; the
  backend validates distance + accuracy and returns the recorded status.
- **Riwayat (History)** — personal attendance history (pull to refresh).
- **Profil (Profile)** — account info + logout.

## Permissions

Location permission is requested on first check-in. The prompt copy is set in
`app.json` (`NSLocationWhenInUseUsageDescription` / Android permissions).

## Build an installable APK (EAS Build — cloud)

This builds a real APK in Expo's cloud — no local Android Studio/SDK needed.

### Prerequisites
- A **free Expo account** → sign up at https://expo.dev/signup
- The APK is pre-configured to talk to the backend at **`http://192.168.0.105:4000`**
  (your PC's Wi-Fi IP), set in `eas.json` → `build.preview.env.EXPO_PUBLIC_API_BASE_URL`.
  If your PC's IP changes, edit that value and rebuild. `usesCleartextTraffic` is
  enabled (via `expo-build-properties`) so the app can reach a plain-HTTP backend.

### Steps
```powershell
cd "c:\Users\lordt\Downloads\Absensi Mahija\mobile"
npm install -g eas-cli          # once
eas login                       # use your Expo account
eas build -p android --profile preview
```
On the first build EAS will ask to **create the project** (say yes) and to
**generate an Android keystore** (say yes — EAS stores it). The build runs in the
cloud (~10–20 min) and prints a **download URL** for the `.apk`. Open that URL on
the phone (or transfer the file) and install it (allow "install unknown apps").

### Make the backend reachable from the phone
1. Phone and PC must be on the **same Wi-Fi**.
2. Run the backend: `cd ../backend; npm run dev` (it listens on all interfaces).
3. Allow port 4000 through Windows Firewall (PowerShell **as Administrator**):
   ```powershell
   New-NetFirewallRule -DisplayName "Absensi backend 4000" -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow
   ```
4. Test from the phone's browser: open `http://192.168.0.105:4000/api/health`
   — you should see `{"success":true,...}`.

> A LAN IP from DHCP can change after a reboot. For a stable setup, either reserve
> a static IP for the PC, or deploy the backend to a public HTTPS URL and put that
> URL in `eas.json` (then you can also drop `usesCleartextTraffic`).

### Alternative: build locally
Requires Android Studio + SDK + JDK 17 installed, then:
```powershell
npx expo run:android --variant release
```
