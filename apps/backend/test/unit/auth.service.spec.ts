import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from '../../src/modules/auth/auth.service';
import { RegisterDto } from '../../src/modules/auth/dto/register.dto';
import { LoginDto } from '../../src/modules/auth/dto/login.dto';
import { PrismaService } from '../../src/database/prisma.service';

describe('AuthService', () => {
  let service: AuthService;
  // Loosely typed mock — Prisma's generated return types are too narrow for
  // partial test fixtures, so we assert shapes with expect() instead.
  let authRepository: {
    findByEmailOrPhone: jest.Mock;
    findById: jest.Mock;
    findFirstByRole: jest.Mock;
  };
  let jwtService: { sign: jest.Mock };
  let prisma: any;

  const registerDto: RegisterDto = {
    name: 'Test Donor',
    email: '  Donor@Example.COM ',
    password: 'supersecret123',
    role: 'DONOR' as any,
  };

  beforeEach(() => {
    authRepository = {
      findByEmailOrPhone: jest.fn(),
      findById: jest.fn(),
      findFirstByRole: jest.fn(),
    };
    jwtService = { sign: jest.fn().mockReturnValue('signed.jwt.token') };
    prisma = { $transaction: jest.fn(), user: { findFirst: jest.fn() } };
    service = new AuthService(authRepository as any, jwtService as unknown as JwtService, prisma as PrismaService);
    delete process.env.ENABLE_DEMO_AUTH;
  });

  afterEach(() => {
    delete process.env.ENABLE_DEMO_AUTH;
  });

  describe('register()', () => {
    it('throws ConflictException when email already exists', async () => {
      authRepository.findByEmailOrPhone.mockResolvedValue({ id: 'existing-user' });

      await expect(service.register(registerDto)).rejects.toBeInstanceOf(ConflictException);
      // Normalizes email (trim + lowercase) before the uniqueness lookup.
      expect(authRepository.findByEmailOrPhone).toHaveBeenCalledWith('donor@example.com');
    });

    it('creates the user in a transaction and returns a signed token without the password hash', async () => {
      authRepository.findByEmailOrPhone.mockResolvedValue(null);

      const createdUser = {
        id: 'user-1',
        name: 'Test Donor',
        email: 'donor@example.com',
        role: 'DONOR',
        passwordHash: 'bcrypt-hash',
      };
      const tx = {
        user: { create: jest.fn().mockResolvedValue(createdUser) },
        centralNGO: { findFirst: jest.fn().mockResolvedValue(null) },
        donorProfile: { create: jest.fn().mockResolvedValue({ id: 'donor-1', userId: 'user-1' }) },
      };
      prisma.$transaction.mockImplementation(async (cb: any) => cb(tx));

      const result = await service.register(registerDto);

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      // DONOR role → donor profile is created inline.
      expect(tx.donorProfile.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ userId: 'user-1' }) }),
      );
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'user-1',
        role: 'DONOR',
        email: 'donor@example.com',
      });
      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.user).not.toHaveProperty('passwordHash');
      // Email must be normalized in the persisted record too.
      expect(tx.user.create.mock.calls[0][0].data.email).toBe('donor@example.com');
    });

    it('hashes the password with bcrypt (never stored in plain text)', async () => {
      authRepository.findByEmailOrPhone.mockResolvedValue(null);
      const tx = {
        user: { create: jest.fn() },
        centralNGO: { findFirst: jest.fn().mockResolvedValue(null) },
        donorProfile: { create: jest.fn() },
      };
      prisma.$transaction.mockImplementation(async (cb: any) => cb(tx));
      tx.user.create.mockImplementation(async ({ data }: any) => ({ id: 'user-1', ...data }));

      await service.register(registerDto);

      const persistedHash = tx.user.create.mock.calls[0][0].data.passwordHash;
      expect(persistedHash).not.toBe(registerDto.password);
      expect(await bcrypt.compare(registerDto.password, persistedHash)).toBe(true);
    });
  });

  describe('login()', () => {
    it('throws UnauthorizedException when the user does not exist', async () => {
      authRepository.findByEmailOrPhone.mockResolvedValue(null);
      const dto: LoginDto = { identifier: 'ghost@example.com', password: 'whatever12345' };

      await expect(service.login(dto)).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('throws UnauthorizedException on a wrong password', async () => {
      const passwordHash = await bcrypt.hash('correct-password-123', 4);
      authRepository.findByEmailOrPhone.mockResolvedValue({ id: 'user-1', passwordHash, role: 'DONOR' });
      const dto: LoginDto = { identifier: 'donor@example.com', password: 'wrong-password-123' };

      await expect(service.login(dto)).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('returns a signed token and strips passwordHash on success', async () => {
      const passwordHash = await bcrypt.hash('correct-password-123', 4);
      const user = {
        id: 'user-1',
        email: 'donor@example.com',
        role: 'DONOR',
        status: 'ACTIVE',
        passwordHash,
      };
      authRepository.findByEmailOrPhone.mockResolvedValue(user);
      const dto: LoginDto = { identifier: 'donor@example.com', password: 'correct-password-123' };

      const result = await service.login(dto);

      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'user-1',
        role: 'DONOR',
        email: 'donor@example.com',
      });
    });

    it('accepts a phone number as the login identifier', async () => {
      authRepository.findByEmailOrPhone.mockResolvedValue(null);
      const dto: LoginDto = { identifier: '+1-555-0201', password: 'whatever12345' };

      await expect(service.login(dto)).rejects.toBeInstanceOf(UnauthorizedException);
      // No @ → treated as a phone, no lowercasing applied.
      expect(authRepository.findByEmailOrPhone).toHaveBeenCalledWith('+1-555-0201');
    });
  });

  describe('quickLogin()', () => {
    it('is disabled unless ENABLE_DEMO_AUTH=true', async () => {
      process.env.ENABLE_DEMO_AUTH = 'false';

      await expect(service.quickLogin('DONOR')).rejects.toBeInstanceOf(ForbiddenException);
      expect(authRepository.findFirstByRole).not.toHaveBeenCalled();
    });

    it('returns a token for the first user of the requested role', async () => {
      process.env.ENABLE_DEMO_AUTH = 'true';
      authRepository.findFirstByRole.mockResolvedValue({
        id: 'user-9',
        email: 'donor@example.com',
        role: 'DONOR',
        passwordHash: 'secret',
      });

      const result = await service.quickLogin('DONOR');

      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('throws NotFoundException when demo auth is enabled but no users exist at all', async () => {
      process.env.ENABLE_DEMO_AUTH = 'true';
      authRepository.findFirstByRole.mockResolvedValue(null);
      prisma.user.findFirst.mockResolvedValue(null);

      await expect(service.quickLogin('DONOR')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects an unknown role instead of hitting the database', async () => {
      process.env.ENABLE_DEMO_AUTH = 'true';

      await expect(service.quickLogin('SUPER_ADMIN')).rejects.toBeInstanceOf(BadRequestException);
      expect(authRepository.findFirstByRole).not.toHaveBeenCalled();
    });

    it('never issues an administrator session through demo quick-login', async () => {
      process.env.ENABLE_DEMO_AUTH = 'true';

      // Admins act on real records, so the demo shortcut must refuse the role
      // outright — before any database lookup, so an admin token cannot be minted.
      await expect(service.quickLogin('PLATFORM_ADMIN')).rejects.toBeInstanceOf(BadRequestException);
      expect(authRepository.findFirstByRole).not.toHaveBeenCalled();
    });

    it('issues a session for every non-admin operational role', async () => {
      process.env.ENABLE_DEMO_AUTH = 'true';

      for (const role of ['DONOR', 'CENTRAL_NGO', 'REGISTERED_ORGANISATION', 'VOLUNTEER', 'PUBLIC_USER']) {
        authRepository.findFirstByRole.mockResolvedValue({ id: `u-${role}`, role, passwordHash: 'x' });

        const result = await service.quickLogin(role);

        expect(authRepository.findFirstByRole).toHaveBeenLastCalledWith(role);
        expect(jwtService.sign).toHaveBeenLastCalledWith(
          expect.objectContaining({ role }),
        );
        expect(result.accessToken).toBe('signed.jwt.token');
      }
    });

    it('never hands back a user whose role differs from the one requested', async () => {
      process.env.ENABLE_DEMO_AUTH = 'true';
      // The repository is the only source of truth: whatever it returns is what the
      // caller gets, so a DONOR request can never observe another role's identity.
      authRepository.findFirstByRole.mockResolvedValue({
        id: 'user-1',
        email: 'ngo@example.com',
        role: 'CENTRAL_NGO',
        passwordHash: 'secret',
      });

      await service.quickLogin('CENTRAL_NGO');

      expect(authRepository.findFirstByRole).toHaveBeenCalledWith('CENTRAL_NGO');
    });
  });

  describe('getMe()', () => {
    it('throws NotFoundException for a missing user', async () => {
      authRepository.findById.mockResolvedValue(null);

      await expect(service.getMe('missing-id')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('never returns the password hash', async () => {
      authRepository.findById.mockResolvedValue({
        id: 'user-1',
        email: 'donor@example.com',
        role: 'DONOR',
        passwordHash: 'bcrypt-hash',
      });

      const result = await service.getMe('user-1');

      expect(result).not.toHaveProperty('passwordHash');
      expect(result.email).toBe('donor@example.com');
    });
  });
});

