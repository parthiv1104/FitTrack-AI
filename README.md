# FitTrack AI

**FitTrack AI** is a production-quality, multi-user fitness tracking SaaS mobile application built with React Native (Expo + TypeScript) and Django REST Framework + PostgreSQL + Google Gemini AI.

## Project Structure

```text
FitTrack-AI/
├── mobile/                 # React Native (Expo Router, TypeScript, NativeWind, Zustand, TanStack Query)
│   ├── app/                # Expo Router screens ((auth), (tabs), secondary screens)
│   ├── components/         # Reusable UI design system & domain cards
│   ├── constants/          # Theme tokens (charcoal, electric lime, typography) & demo data
│   ├── hooks/              # Auth & query hooks
│   ├── services/           # Axios/fetch API client & SecureStore token management
│   ├── store/              # Zustand stores (auth, UI/workout state)
│   ├── types/              # Shared TypeScript interfaces
│   └── assets/             # App icons, splash, images
├── backend/                # Django 5 + DRF + SimpleJWT + PostgreSQL + Celery/Redis
│   ├── config/             # Django settings, URLs, WSGI/ASGI, Celery config
│   ├── accounts/           # Custom email User, UserProfile, JWT auth, onboarding & macro targets
│   ├── exercises/          # Exercise library & categories (Phase 2)
│   ├── workouts/           # Workout plans, schedules, sessions, sets (Phase 2)
│   ├── nutrition/          # Food database, meals, water tracking (Phase 3)
│   ├── analytics/          # Progress & strength analytics (Phase 4)
│   ├── ai_coach/           # Google Gemini AI service layer (Phase 5)
│   ├── subscriptions/      # SaaS plans & feature gating (Phase 6)
│   ├── notifications/      # Reminders & push notification scheduling (Phase 6)
│   ├── requirements.txt
│   └── manage.py
├── docs/                   # Phase architecture & deployment documentation
└── README.md
```

## Local Development Setup

### 1. Backend (Django + PostgreSQL)

1. Ensure PostgreSQL is running and create the database/user matching `backend/.env`:
   ```sql
   CREATE USER fittrack WITH PASSWORD 'fittrack_dev_password' CREATEDB;
   CREATE DATABASE fittrack_ai OWNER fittrack;
   ```

2. Activate the virtual environment, run migrations, and start the server:
   ```powershell
   cd backend
   .\.venv\Scripts\Activate.ps1
   python manage.py makemigrations
   python manage.py migrate
   python manage.py runserver 0.0.0.0:8000
   ```

3. Run backend tests:
   ```powershell
   python manage.py test accounts
   ```

### 2. Mobile App (React Native + Expo)

1. Configure API URL in `mobile/.env` (copy from `mobile/.env.example`):
   - Android Emulator: `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api/v1`
   - Physical Device (same Wi-Fi): `EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:8000/api/v1`
   - iOS Simulator: `EXPO_PUBLIC_API_URL=http://localhost:8000/api/v1`

2. Install dependencies and start Expo:
   ```powershell
   cd mobile
   npm install
   npx expo start
   ```
   Press `a` to open in Android Studio Emulator, or scan the QR code with Expo Go / development build.
