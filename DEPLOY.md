# Deploy Absensi Mahija (free tier)

Recommended free stack:

| Part        | Host                | Notes                                   |
|-------------|---------------------|-----------------------------------------|
| Backend API | **Render** (free web service) | persistent Node server, free HTTPS. Sleeps after ~15 min idle → first request after sleep is slow (~50s cold start). |
| Admin web   | **Vercel** (or Netlify) | static SPA, free HTTPS, instant.        |
| Mobile      | EAS Build APK       | just repoint to the backend HTTPS URL.  |

Everything deploys from a **GitHub repository**, so step 0 is pushing the code.

---

## 0) Put the code on GitHub

From the project root (`Absensi Mahija`):

```powershell
git init
git add .
git commit -m "Absensi Mahija: backend, admin, mobile"
git branch -M main
git remote add origin https://github.com/<you>/absensi-mahija.git
git push -u origin main
```

> `.gitignore` already excludes `.env`, `service-account.json`, and `node_modules`.
> **Verify** none of those got committed: `git ls-files | findstr /i "env service-account"`
> should print **nothing**.

---

## 1) Backend → Render

1. Sign up at https://render.com (free, can use GitHub login).
2. **New → Blueprint** → connect your repo. Render reads [`render.yaml`](render.yaml)
   and proposes the `absensi-mahija-backend` service. Click **Apply**.
   - (Or **New → Web Service** manually: Root Dir `backend`, Build `npm install`,
     Start `npm start`, Plan **Free**.)
3. Open the service → **Environment** → set the secrets (marked `sync:false`):
   - `GOOGLE_SHEETS_SPREADSHEET_ID` = your sheet id.
   - `GOOGLE_SERVICE_ACCOUNT_JSON` = the **full** service-account JSON on one line
     (the same value as in your local `.env`).
   - `CORS_ORIGINS` = your admin URL — fill this in **after** step 2
     (e.g. `https://absensi-mahija-admin.vercel.app`). You can put a placeholder
     now and update it later; a save triggers a redeploy.
4. Wait for deploy → you get a URL like `https://absensi-mahija-backend.onrender.com`.
5. Test: open `https://<your-backend>.onrender.com/api/health` → `{"success":true,...}`.

> **Bootstrap note:** you already ran `npm run bootstrap` locally against the same
> Google Sheet, so the tabs/seed data exist — no need to run it again on Render.
> The sheet is the shared database for both local and deployed backends.

---

## 2) Admin web → Vercel

1. Sign up at https://vercel.com (GitHub login).
2. **Add New → Project** → import your repo.
3. Set **Root Directory** = `admin` (important — it's a monorepo).
   Vercel auto-detects Vite; [`admin/vercel.json`](admin/vercel.json) handles the
   SPA rewrites.
4. **Environment Variables** → add:
   - `VITE_API_BASE_URL` = your Render backend URL (no trailing slash),
     e.g. `https://absensi-mahija-backend.onrender.com`
5. **Deploy** → you get `https://<project>.vercel.app`.
6. Go back to **Render → CORS_ORIGINS** and set it to this Vercel URL. Save (redeploys).

### Netlify alternative
Use [`netlify.toml`](netlify.toml) (already configured: base `admin`, publish
`admin/dist`, SPA redirect). Set `VITE_API_BASE_URL` in Site settings →
Environment variables.

---

## 3) Mobile APK → point to the deployed backend

Now that the backend has a stable HTTPS URL, update the APK config:

1. Edit [`mobile/eas.json`](mobile/eas.json): set both `EXPO_PUBLIC_API_BASE_URL`
   values to your Render URL, e.g. `https://absensi-mahija-backend.onrender.com`.
2. (Optional) Since it's now HTTPS, you can remove `usesCleartextTraffic` from
   `mobile/app.json`.
3. Rebuild: `cd mobile; eas build -p android --profile preview`.

The APK now works from **any network** (mobile data or Wi-Fi) — no PC required.

---

## Cost & limits (free tiers)

- **Render free**: 1 web service, sleeps when idle (cold start ~50s), 750 hrs/mo.
  Fine for a 5–15 person office. Upgrade ($7/mo) removes sleep if needed.
- **Vercel/Netlify free**: generous for a static admin panel.
- **Google Sheets API**: free; well within quota at this scale.

## Security reminder

- Never commit `.env` or `service-account.json` (already gitignored).
- Your repo currently contains a real service-account key in your local `.env`
  only — keep it out of git. If it was ever exposed, rotate the key in Google Cloud.
- `CORS_ORIGINS` should list only your real admin URL(s), not `*`.
