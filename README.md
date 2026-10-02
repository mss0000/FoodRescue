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
   - **Platform Admin**: User management, verification approvals, system audit logs, and complaint resolution.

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

## 👥 Demo Accounts (Password: `password123`)

| Role | Email | Name / Organisation |
|---|---|---|
| **Central NGO** | `ngo@shareplate.org` | Marcus Sterling (Lead Coordinator) |
| **Donor** | `donor@bistro.com` | Chef Antonio Rossi (Green Garden Bistro) |
| **Registered Org** | `org@sunshine.org` | Sister Mary Teresa (Sunshine Children's Home) |
| **Volunteer** | `volunteer@rivera.com` | Alex Rivera (Van Courier) |
| **Public User** | `public@user.com` | Elena Gomez |
| **Admin** | `admin@shareplate.org` | Sarah Jenkins |

*(You can also use the 1-Click Demo Role Switcher bar at the top of the web UI to instantly switch personas without typing credentials!)*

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