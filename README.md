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

4. **Role-Based Portal Access**:
   - Stakeholders use their own registered accounts to access the portals allowed for their role.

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

## 🔐 Accounts and administrator access

This application uses live accounts and data from the configured database. There
is no demo mode, demo account switcher, or one-click role login. Create an account
from the registration page for the supported public roles, or sign in with an
account that already exists in the database. Volunteer accounts must be submitted
as applications and approved by the NGO before they can take delivery tasks.

Administrator access requires a real `PLATFORM_ADMIN` account provisioned in the
database. The admin portal is not available through public registration.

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

The seed script is for disposable development data only. It deletes existing
application records before recreating demo fixtures; do not run it against a
database whose records need to be kept.

---

## Core API Endpoints

- `GET /api/reports/impact` — Platform-wide food rescue KPIs, distribution & utilization rates, CO2/water offsets.
- `GET /api/reports/traceability/:donationId` — Complete chronological lifecycle graph and audit ledger for any donation.
- `GET /api/inventory` — Real-time inventory ledger with remaining/allocated/delivered quantities.
- `GET /api/organisations/available-food` — Approved recipient organisations can view unallocated, unexpired food.
- `POST /api/organisations/:id/requirements` — Submit a general food request or request an available item with `inventoryItemId`.
- `GET /api/allocations/requests/open` — NGO staff queue of open food requests with remaining requested quantities.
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