# SharePlate

Food rescue & redistribution platform — one central NGO hub, registered organisations,
volunteers, and a public surplus marketplace. Full spec: see the SRS (keep alongside this
repo, or drop into docs/ if you add that folder back).

Stack: NestJS + TypeScript · React + Vite + TypeScript · PostgreSQL + Prisma · Redis.

## Build order
1. Auth, Users, Donors, Donations
2. NGO verification, Logistics (pickup), Volunteers, Inventory receipt
3. Organisations, Allocations, Logistics (delivery)
4. Marketplace, Orders
5. Notifications, Tracking, Uploads, Reports, Admin

## Dev setup
```
pnpm install
cp .env.example apps/backend/.env
docker compose -f infra/docker-compose.yml up -d
pnpm prisma:generate
pnpm prisma:migrate
pnpm dev:backend
pnpm dev:web
```
