# Durom's Touch Clinic (DTC Telemedicine)

A full-stack telemedicine web application built with Next.js App Router, Supabase, Paystack, and Resend, featuring separate portals for patients (`/user/*`) and clinicians/admins (`/doctor/*`).

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4
- **Backend & Database:** Next.js Route Handlers, Supabase (Auth, Postgres with RLS, private Storage buckets)
- **Payments:** Paystack (registration activation & consultation checkout + verification)
- **Email & Calendar:** Resend (`resend`) with RFC 5545 `.ics` calendar invitations & cancellations

## Key Features

- **Patient Portal (`/user/*`)**
  - Registration with Paystack activation checkout (Card / Bank Transfer) and payment recovery flow
  - Supabase SSR authentication, login redirect preservation, and password reset (`/user/forgot-password` → `/api/auth/confirm` → `/user/reset-password`)
  - Consultation booking with clinician availability slot checks and dedicated appointment detail pages (`/user/appointments/[id]`)
  - Vitals tracking, clinical notes/records, private patient uploads, payment history, notifications center, profile settings, and support form (`/api/support`)

- **Doctor / Admin Portal (`/doctor/*`)**
  - Overview dashboard with today's schedule, pending requests, patient count, and monthly revenue
  - Appointment management (`/doctor/appointments` & `/doctor/appointments/[id]`) to review patient vitals/records before approving with a meeting link, declining, rescheduling, marking missed, cancelling, or completing consultations with clinical notes
  - Patient roster & profiles (`/doctor/patients/[id]`), services & availability configuration, revenue tracking, notifications, and profile settings

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SECRET_KEY=your_supabase_secret_key
NEXT_PUBLIC_APP_URL=http://localhost:3000

PAYSTACK_SECRET_KEY=your_paystack_secret_key

RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=your_resend_from_email
SUPPORT_EMAIL=your_support_email

```

### 3. Database setup

Run [dtc_full_setup.sql](./dtc_full_setup.sql) in the Supabase SQL Editor to create tables, triggers, RLS policies, and private storage buckets (`passports`, `patient-uploads`, `medical-documents`, `avatars`).

In **Supabase Dashboard → Authentication → URL Configuration**, set your Site URL and add `<APP_URL>/api/auth/confirm` to **Redirect URLs** for password recovery.

### 4. Run the app

```bash
npm run dev      # Start development server at http://localhost:3000
npm run build    # Production build
npm start        # Start production server
npm run lint     # Run ESLint
```

## Project Structure

```text
├── dtc_full_setup.sql          # Supabase schema, triggers, RLS policies & storage buckets
└── src/
    ├── app/
    │   ├── api/                # Route handlers (auth, appointments, payments, patients, support, etc.)
    │   ├── user/               # Patient auth & dashboard pages
    │   └── doctor/             # Doctor/admin auth & dashboard pages
    ├── components/             # UI primitives, layout, navigation & shared modals
    ├── context/                # Modal context providers
    ├── hooks/                  # Data-fetching & mutation hooks
    └── lib/
        ├── services/           # Business logic (registration, appointments, paystack, email, calendar, notifications)
        ├── supabase/           # SSR, browser, admin clients & session proxy
        ├── types/              # Shared TypeScript types
        └── utils/              # Validation, formatting, storage signing & redirect helpers
```
