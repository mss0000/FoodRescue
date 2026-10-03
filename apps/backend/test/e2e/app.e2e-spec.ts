import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AddressInfo } from 'net';
import { AppModule } from '../../src/app.module';

// E2E happy-path chain: register → login → create donation → reports/impact.
//
// Database isolation: DATABASE_URL points at a throwaway SQLite file
// (prisma/test-e2e.db) and `prisma db push` provisions it in beforeAll, so the
// developer database (shareplate.db) is never read or written by this suite.

const BACKEND_DIR = path.resolve(__dirname, '..', '..');
const TEST_DB_FILE = path.join(BACKEND_DIR, 'prisma', 'test-e2e.db');
const TEST_DB_URL = `file:${TEST_DB_FILE.replace(/\\/g, '/')}`;

// Must be set before AppModule/ConfigModule/PrismaClient are instantiated.
process.env.DATABASE_URL = TEST_DB_URL;
process.env.JWT_SECRET = 'e2e-test-secret-long-enough-for-env-validation-32';
process.env.JWT_EXPIRES_IN = '1h';
process.env.ENABLE_DEMO_AUTH = 'false';

let app: INestApplication;
let baseUrl: string;

interface HttpResult {
  status: number;
  body: any;
}

async function http(
  method: string,
  urlPath: string,
  opts: { token?: string; body?: unknown } = {},
): Promise<HttpResult> {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

function removeTestDb() {
  for (const suffix of ['', '-journal', '-shm', '-wal']) {
    fs.rmSync(TEST_DB_FILE + suffix, { force: true });
  }
}

beforeAll(async () => {
  // 1. Fresh throwaway schema.
  removeTestDb();
  execSync('npx prisma db push --skip-generate', {
    cwd: BACKEND_DIR,
    env: { ...process.env, DATABASE_URL: TEST_DB_URL },
    stdio: 'pipe',
  });

  // 2. Boot the app mirroring main.ts (global prefix + validation pipe).
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  await app?.close();
  removeTestDb();
});

describe('SharePlate e2e — auth → donation → impact chain', () => {
  const donorEmail = 'e2e-donor@example.com';
  const donorPassword = 'LongEnoughPass123!';
  let authToken = '';
  let donationId = '';

  it('rejects registration with a too-short password (ValidationPipe)', async () => {
    const res = await http('POST', '/api/auth/register', {
      body: { name: 'X', email: 'short@example.com', password: 'abc', role: 'DONOR' },
    });

    expect(res.status).toBe(400);
  });

  it('rejects unknown fields in the register payload (whitelist)', async () => {
    const res = await http('POST', '/api/auth/register', {
      body: {
        name: 'X',
        email: 'extra@example.com',
        password: donorPassword,
        role: 'DONOR',
        phone: 'not-allowed',
      },
    });

    expect(res.status).toBe(400);
  });

  it('registers a donor and never returns the password hash', async () => {
    const res = await http('POST', '/api/auth/register', {
      body: { name: 'E2E Donor', email: donorEmail, password: donorPassword, role: 'DONOR' },
    });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user.email).toBe(donorEmail);
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('returns 409 for a duplicate email', async () => {
    const res = await http('POST', '/api/auth/register', {
      body: { name: 'E2E Donor', email: donorEmail, password: donorPassword, role: 'DONOR' },
    });

    expect(res.status).toBe(409);
  });

  it('returns 401 for a wrong password', async () => {
    const res = await http('POST', '/api/auth/login', {
      body: { identifier: donorEmail, password: 'WrongPassword123!' },
    });

    expect(res.status).toBe(401);
  });

  it('logs the donor in and stores the token', async () => {
    const res = await http('POST', '/api/auth/login', {
      body: { identifier: donorEmail, password: donorPassword },
    });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    authToken = res.body.accessToken;
  });

  it('rejects donation creation without a token (global JwtAuthGuard)', async () => {
    const res = await http('POST', '/api/donations', { body: {} });

    expect(res.status).toBe(401);
  });

  it('creates a donation as the authenticated donor', async () => {
    const res = await http('POST', '/api/donations', {
      token: authToken,
      body: {
        foodName: 'E2E Test Biryani',
        category: 'COOKED_MEALS',
        quantity: 15,
        unit: 'MEALS',
        expiryAt: new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
        pickupAddress: '1 Test Street',
      },
    });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PENDING_VERIFICATION');
    expect(res.body.id).toEqual(expect.any(String));
    donationId = res.body.id;
  });

  it("lists the donor's own donation via /donations/mine", async () => {
    const res = await http('GET', '/api/donations/mine', { token: authToken });

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.map((d: any) => d.id)).toContain(donationId);
  });

  it('serves public impact KPIs that include the new donation (/reports/impact)', async () => {
    const res = await http('GET', '/api/reports/impact');

    expect(res.status).toBe(200);
    // 15 MEALS submitted by the donor above are visible in the platform totals.
    expect(res.body.totalFoodDonated).toBeGreaterThanOrEqual(15);
    expect(typeof res.body.utilizationRate).toBe('number');
    expect(typeof res.body.distributionRate).toBe('number');
    expect(typeof res.body.co2EmissionsSavedKg).toBe('number');
    expect(typeof res.body.waterSavedLiters).toBe('number');
  });

  it('keeps demo quick-login disabled', async () => {
    const res = await http('POST', '/api/auth/quick-login', { body: { role: 'DONOR' } });

    expect(res.status).toBe(403);
  });
});

