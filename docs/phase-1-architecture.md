# FitTrack AI — Phase 1: Foundation Architecture

## Overview
FitTrack AI is a multi-user fitness tracking SaaS mobile application built with:
- **Mobile**: React Native, Expo, TypeScript, Expo Router, NativeWind, Zustand, TanStack Query, React Hook Form + Zod
- **Backend**: Python, Django, Django REST Framework, PostgreSQL, SimpleJWT, Django CORS Headers, Celery + Redis

## Phase 1 Deliverables
1. Monorepo structure (`mobile/`, `backend/`, `docs/`, `docker-compose.yml`)
2. Django backend with 8 SaaS apps (`accounts`, `exercises`, `workouts`, `nutrition`, `analytics`, `ai_coach`, `subscriptions`, `notifications`)
3. Custom `User` (email-based login) & `UserProfile` (onboarding metrics + transparent BMR/TDEE/macro target calculation)
4. JWT authentication endpoints (`/api/v1/auth/register/`, `/login/`, `/refresh/`, `/logout/`, `/me/`, `/onboarding/`, `/password-reset/`)
5. Expo mobile app with dark charcoal + electric lime design system, SecureStore token persistence, Login/Register/Onboarding flows, and 5-tab navigation with a polished Home Dashboard (demo data clearly labeled).
