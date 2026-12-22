# 24/7 Production Deployment & Play Store Guide

To run **FitTrack AI** 24/7 without your PC running, deploy the **backend** to a cloud server and build a **standalone Android APK/AAB** for your phone.

---

## Part 1: Deploy Backend 24/7 (Render / Railway / VPS)

1. **Provision Managed PostgreSQL** on your cloud provider (Render, Railway, Neon, or Supabase) and note `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`.
2. **Create a Python Web Service** pointing to `backend/`:
   - **Build Command:**
     ```bash
     pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate
     ```
   - **Start Command:**
     ```bash
     gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 3
     ```
3. **Set Environment Variables** on the cloud service:
   - `DJANGO_SECRET_KEY=<long-random-secret>`
   - `DJANGO_DEBUG=False`
   - `DJANGO_ALLOWED_HOSTS=your-app.onrender.com`
   - `CORS_ALLOWED_ORIGINS=https://your-app.onrender.com`
   - `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`
   - `GEMINI_API_KEY=<your-gemini-key>`
4. Verify `https://your-app.onrender.com/api/v1/health/` returns `{"status": "ok"}`.

---

## Part 2: Build Standalone Android App (Expo EAS)

1. Update `mobile/.env` (or EAS environment secrets) to point to your live HTTPS backend:
   ```env
   EXPO_PUBLIC_API_URL=https://your-app.onrender.com/api/v1
   ```
2. Install EAS CLI and log in:
   ```powershell
   npm install -g eas-cli
   eas login
   ```
3. **Build an installable `.apk` for your phone (Preview):**
   ```powershell
   cd mobile
   eas build --platform android --profile preview
   ```
   Download and install the `.apk` on your Android phone—it now runs 24/7 with your PC turned off.
4. **Build a `.aab` for Google Play Store (Production):**
   ```powershell
   cd mobile
   eas build --platform android --profile production
   ```
