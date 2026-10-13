# SharePlate – Food Rescue Network Management System

A centralized food rescue and redistribution web platform designed to eliminate edible food waste by seamlessly connecting **Food Donors**, a **Central NGO**, **Registered Recipient Organisations**, **Volunteers**, **Public Citizens**, and **Beneficiaries**.

---

## 🌟 Key Architecture & Capabilities

1. **Food Traceability & Conservation of Mass**:
   - Every single gram of food is tracked across its complete lifecycle:
     $$\text{Donated} = \text{Distributed} + \text{Claimed} + \text{Remaining} + \text{Damaged} + \text{Expired}$$
   - Immutable audit trail ledger recording every state change (`RECEIVED`, `ALLOCATED`, `DELIVERED`, `DISTRIBUTED`, `LISTED_PUBLIC`, `PUBLIC_CLAIMED`).

2. **6 Stakeholder Roles with Distinct Portals**:
   - **Donor**: List surplus meals, upload food photos, set pickup times, specify food safety handling notes, and track real-time donation progress.
   - **Central NGO Control Hub**: Inspect and verify food donations, manage inventory ledger, monitor urgency (<3h rescue windows), smart need-based allocations, volunteer courier dispatch, and publish public surplus.
   - **Registered Organisation**: Submit food requirements, manage beneficiary groups and dietary headcounts, confirm delivery receipts, and log meals served.
   - **Volunteer Courier**: Set availability status, view vehicle capacity match, accept/decline rescue tasks, update trip statuses (`READY_FOR_PICKUP` → `PICKED_UP` → `IN_TRANSIT` → `DELIVERED`), and upload digital Proof-of-Delivery (POD).
   - **Public Marketplace**: Search and reserve free or low-cost surplus portions with unique pickup claim codes before expiration.
   - **Platform Admin**: User management (suspending an account is confirmed first, and the API refuses to suspend your own account or the last active administrator, so the platform cannot be locked out), verification approvals, system audit logs, and complaint resolution.

   Each role-specific portal checks the signed-in user's role before rendering its
   contents. Users without the required role see a portal-specific sign-in link.
   Volunteer accounts are created through a separate application form and remain
   unavailable for pickup tasks until the NGO approves them in the Volunteer
   Applications page. Vehicle and identity details come from the application,
   not dashboard defaults.

3. **Smart Need-Based Allocation Engine**:
   - Multi-criteria rule-based algorithm ranking recipient organisations by:
     - Expiry urgency window (+35 pts)
     - Active food requirements match (+25 pts)
     - Request priority (+20 pts)
     - Beneficiary capacity & headcounts (+15 pts)
     - Nutritional/dietary compatibility (+5 pts)

4. **1-Click Demo Switcher Bar**:
   - Instant role switching on the top navigation bar to test all 6 stakeholder experiences with pre-seeded demo accounts.

---

## 🛠️ Tech Stack

- **Backend**: NestJS, TypeScript, Prisma ORM, SQLite (zero-config dev default) / MySQL 8.0 (production ready), JWT Authentication, Role Guards.
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Axios.
- **Database**: Relational schema with 23 models, supporting both SQLite (`apps/backend/prisma/shareplate.db`) and MySQL (`schema.mysql.prisma` & `schema.mysql.sql`).
- **Containerization**: `docker-compose.yml` for optional MySQL 8.0 + Adminer.

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- **Node.js**: v18+ (tested on Node.js v24)
- **npm**: v10+

### 2. Install Dependencies
Run from the root directory:
```bash
npm install
```

### 3. Database Setup (Zero-Config SQLite)
From the repository root:
```bash
# Push schema to SQLite database
npm --prefix apps/backend run prisma:push

# Seed realistic demo data (donations, inventory, deliveries, organisations, claims)
npm --prefix apps/backend run seed
```

The seed command writes demo records into the database; those records remain visible even when the UI Demo Mode switch is off. To start with no sample records, use a fresh empty database and skip the seed command.

*(Optional: If you wish to use MySQL instead, start `docker compose up -d` and use `apps/backend/.env.mysql`)*

### 4. Running the Application

**Start the Backend API:**
```bash
npm --prefix apps/backend run start:dev
```
*API runs at `http://localhost:3000/api`*

**Start the Frontend Web App:**
```bash
npm --prefix apps/web run dev
```
*Web application runs at `http://localhost:5173`*

---

## 🧪 Demo Mode vs. Live Mode

SharePlate has two mutually exclusive data modes, toggled from the navbar:

| | **Demo Mode** (on) | **Live Mode** (off) |
|---|---|---|
| Data source | Fabricated fixtures in `apps/web/src/lib/demo-data.ts` | Real rows from the database |
| API calls | None — screens render locally | Every screen queries `/api/*` |
| Purpose | Demos & presentations | Running the actual system |

- **Picking a demo account switches demo mode on automatically.**
- Demo mode is **not persisted** — it lives in React state only, so restarting the
  backend (or reloading the page) reverts it to the demo default.
- In live mode **no made-up values are ever rendered**: a failed request shows an
  error, never a fallback fixture.
- `useDemoData` (`apps/web/src/hooks/useDemoData.ts`) is the single place this
  rule is enforced, so new screens cannot accidentally leak demo data.

### Demo Personas

Selecting any of these signs you in **and** enables demo mode. They can also be
reached from the 1-click role switcher bar at the top of the UI.

| Role | Email | Name / Organisation |
|---|---|---|
| **Central NGO** | `ngo@shareplate.org` | Marcus Sterling (Lead Coordinator) |
| **Donor** | `donor@bistro.com` | Chef Antonio Rossi (Green Garden Bistro) |
| **Registered Org** | `org@sunshine.org` | Sister Mary Teresa (Sunshine Children's Home) |
| **Volunteer** | `volunteer@rivera.com` | Alex Rivera (Van Courier) |
| **Public User** | `public@user.com` | Elena Gomez |

### 🔐 Administrator sign-in (Live Mode only)

`PLATFORM_ADMIN` is deliberately **not** a demo persona — administrators mutate
real records, so they can never be impersonated by a demo shortcut.

1. Toggle **demo mode off** (navbar → *Exit Demo*).
2. A dedicated *Administrator sign-in* panel appears on `/login`.
3. Sign in with real credentials (`admin@shareplate.org`, password `password123`
   after seeding).

The panel validates the role after authentication and refuses non-admin accounts
rather than silently dropping them into the normal portal.

The live admin directory covers accounts across all stakeholder roles and exposes
their associated profile details and recorded operational activity. Admins can edit
account/profile details, approve or reject organisation and volunteer verification,
activate or suspend accounts, and permanently delete accounts when they have no
dependent rescue or complaint records. The last platform administrator and the
signed-in administrator cannot be deleted; deleting an account with retained
business records is refused so the rescue history remains intact.

Passwords are stored as one-way hashes and are never viewable by administrators.
Public users can request help from `/password-reset`; an admin reviews the request,
issues a one-time code that expires after 30 minutes, and must share it through a
verified private channel after independently verifying the user's identity. Reset requests, issuance, and completion are recorded in
the audit trail; the code and password are not logged or stored in plaintext.

> **Enabling the demo switcher**
> Demo sign-in needs demo auth switched on for both apps:
> - `apps/backend/.env` → `ENABLE_DEMO_AUTH="true"`
> - `apps/web/.env` → `VITE_ENABLE_DEMO_MODE="true"` (unset also works in `vite dev`)
>
> Leave `ENABLE_DEMO_AUTH="false"` in any shared or production deployment:
> `POST /api/auth/quick-login` is a public endpoint that issues a real JWT for the
> seeded user of the requested role. It never falls back to an arbitrary account,
> returns `403` unless the flag is explicitly `"true"`, and rejects
> `PLATFORM_ADMIN`.
>
> If a role returns `404 No demo account found`, the database is not seeded — run
> `npm --prefix apps/backend run seed`.

---

## Core API Endpoints

- `GET /api/reports/impact` — Platform-wide food rescue KPIs, distribution & utilization rates, CO2/water offsets.
- `GET /api/reports/traceability/:donationId` — Complete chronological lifecycle graph and audit ledger for any donation.
- `GET /api/inventory` — Real-time inventory ledger with remaining/allocated/delivered quantities.
- `GET /api/allocations/suggest/:inventoryItemId` — Scored organisation candidate rankings from the Smart Allocation Engine.
- `POST /api/allocations` — Create allocation, reserve stock, and automatically dispatch delivery task.
- `POST /api/deliveries/:id/proof` — Upload digital proof of delivery and timestamp handover.
- `POST /api/organisations/deliveries/:id/confirm-receipt` — Confirm received quantity against dispatched payload.
- `POST /api/organisations/:id/distributions` — Log beneficiary meals served to close food journey.
- `GET /api/public-listings` — Browse active public surplus with search and free/low-cost filters.
- `POST /api/public-listings/:id/claim` — Citizen claim reservation with auto-closing when stock exhausts.

---

## 🧪 Build & Test Verification

```bash
# Build backend
npm --prefix apps/backend run build

# Build frontend
npm --prefix apps/web run build
```
cd apps/backend && npm run start:dev
cd apps/web && npm run dev