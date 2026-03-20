# Nikah Naama

Digital Islamic Marriage Registration System built with Expo React Native + Express backend.

## Architecture
- **Frontend**: Expo React Native with file-based routing (expo-router)
- **Backend**: Express.js with TypeScript (serves APIs + landing page)
- **Database**: PostgreSQL (shared across all users via REST API)
- **Theme**: Islamic green (#0D6B3F) and gold (#C8A951) with Inter font

## Features
- 2 main user types: Admin (app owner), Masjid Authorities
- Admin sees ALL data globally; masjids see only their own data
- Masjid registration with 3-step flow (info → 7 committee members → UPI payment)
- Nikah registration with Aadhaar duplicate prevention, date picker, couple photo upload
- Certificate with masjid name as header, Islamic design, print/share as PDF
- Admin-only nikah edit feature
- Matrimony page for marriage proposals managed by masjid/admin
- Contact info shared only after interest verification
- Masjid Jobs: vacancies for Aalim, Hafiz, Qari, Mufti, Muezzin posted by masjid authorities
- Job Seeker profiles: candidates can create bio-data with photo, qualification, experience
- Donation: masjid provides UPI ID during registration, admin verifies, users donate via UPI
- WhatsApp integration for all communications (credentials, certificates, donations, registration)

## WhatsApp Integration
- `lib/whatsapp.ts` - Utility functions for WhatsApp sharing
- On web: uses `window.open` with `wa.me` links (with fallback to `window.location.href`)
- On mobile: uses `whatsapp://` deep links with fallback to `wa.me` URLs
- Certificate sharing, credential sharing, registration confirmation, donation receipt

## Data Flow
- App owner shares app link to masjid authorities
- Masjid authorities register via the app → data goes to PostgreSQL database
- Admin (app owner) can see ALL registrations, nikahs, proposals, jobs from all masjids
- Each masjid authority only sees their own data when logged in

## Key Files
- `lib/storage.ts` - API client layer (calls backend REST endpoints, sessions in AsyncStorage)
- `lib/whatsapp.ts` - WhatsApp sharing utility functions
- `lib/query-client.ts` - React Query client with API base URL config
- `server/index.ts` - Express server setup with CORS, body parsing, static files
- `server/routes.ts` - All REST API routes (CRUD for masjids, nikahs, matrimony, jobs, profiles, settings)
- `server/db.ts` - PostgreSQL connection pool
- `app/index.tsx` - Home screen with role selection (5 cards: Admin, Masjid, Matrimony, Jobs, Donate)
- `app/masjid-register.tsx` - 3-step masjid registration with UPI payment + donation UPI
- `app/nikah-register.tsx` - 3-step nikah registration with date picker and photo upload
- `app/certificate/[id].tsx` - Certificate view with print/share/WhatsApp
- `app/admin-dashboard.tsx` - Admin dashboard with stats
- `app/admin-nikahs.tsx` - Admin nikah list with edit button
- `app/admin-edit-nikah.tsx` - Admin-only nikah editing
- `app/admin-masjids.tsx` - Manage masjids with WhatsApp credential sharing
- `app/matrimony.tsx` - Browse marriage proposals
- `app/matrimony-add.tsx` - Add new proposal (admin/masjid only)
- `app/masjid-dashboard.tsx` - Masjid dashboard
- `app/jobs.tsx` - Job vacancies listing with role filters, job seekers tab
- `app/job-post.tsx` - Post new job vacancy (masjid/admin)
- `app/job-profile-create.tsx` - Create job seeker profile with photo
- `app/job-profiles.tsx` - Browse all job seeker profiles
- `app/donate.tsx` - Donation screen with masjid search, UPI payment, WhatsApp sharing
- `app/masjid-detail/[id].tsx` - Masjid detail view with admin UPI editing

## Database Tables
- `settings` - App settings (UPI ID, fees, admin password)
- `masjids` - Masjid registrations with committee (JSONB), status, payment info
- `nikahs` - Nikah registrations with groom/bride (JSONB), certificate ID
- `matrimony` - Marriage proposals
- `jobs` - Job vacancies
- `job_profiles` - Job seeker profiles

## API Endpoints
- `GET/PUT /api/settings` - App settings
- `POST /api/admin/login` - Admin authentication
- `GET/POST /api/masjids` - Masjid CRUD
- `POST /api/masjids/login` - Masjid login
- `PUT /api/masjids/:id/approve|reject` - Admin approval
- `GET/POST /api/nikahs` - Nikah CRUD
- `GET /api/nikahs/check-aadhaar/:aadhaar` - Duplicate check
- `GET/POST /api/matrimony` - Matrimony proposals
- `GET/POST /api/jobs` - Job vacancies
- `GET/POST /api/profiles` - Job seeker profiles
- `GET /api/stats` - Dashboard statistics

## Ports
- Frontend (Expo): 8081
- Backend (Express): 5000

## Security
- Admin password: configurable in settings, functional for login
- Matrimony contact info: shared only after verification by masjid/admin
- Donation UPI: set by masjid during registration, verified by admin
