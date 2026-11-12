import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from '../../src/modules/auth/auth.service';
import { RegisterDto } from '../../src/modules/auth/dto/register.dto';
import { RegisterVolunteerDto } from '../../src/modules/auth/dto/register-volunteer.dto';
import { LoginDto } from '../../src/modules/auth/dto/login.dto';
import { PrismaService } from '../../src/database/prisma.service';

describe('AuthService', () => {
  let service: AuthService;
  // Loosely typed mock — Prisma's generated return types are too narrow for
  // partial test fixtures, so we assert shapes with expect() instead.
  let authRepository: {
    findByEmailOrPhone: jest.Mock;
    findById: jest.Mock;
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
    };
    jwtService = { sign: jest.fn().mockReturnValue('signed.jwt.token') };
    prisma = { $transaction: jest.fn(), user: { findFirst: jest.fn() } };
    service = new AuthService(authRepository as any, jwtService as unknown as JwtService, prisma as PrismaService);
  });

  describe('register()', () => {
    it('throws ConflictException when email already exists', async () => {
      authRepository.findByEmailOrPhone.mockResolvedValue({ id: 'existing-user' });

      await expect(service.register(registerDto)).rejects.toBeInstanceOf(ConflictException);
      // Normalizes email (trim + lowercase) before the uniqueness lookup.
      expect(authRepository.findByEmailOrPhone).toHaveBeenCalledWith('donor@example.com');
    });

    describe('registerVolunteer()', () => {
      it('creates a pending volunteer profile using only the submitted application details', async () => {
        authRepository.findByEmailOrPhone.mockResolvedValue(null);
        const createdUser = {
          id: 'volunteer-1',
          name: 'Test Volunteer',
          email: 'volunteer@example.com',
          role: 'VOLUNTEER',
          passwordHash: 'bcrypt-hash',
        };
        const tx = {
          user: { create: jest.fn().mockResolvedValue(createdUser) },
          volunteerProfile: { create: jest.fn().mockResolvedValue({ id: 'profile-1' }) },
        };
        prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
        const dto: RegisterVolunteerDto = {
          name: 'Test Volunteer',
          email: ' Volunteer@Example.com ',
          password: 'supersecret123',
          phone: '+1 555 0123',
          identificationInfo: 'Government photo ID, to be checked in person',
          hasVehicle: false,
        };

        await service.registerVolunteer(dto);

        expect(tx.user.create.mock.calls[0][0].data).toEqual(expect.objectContaining({
          email: 'volunteer@example.com',
          phone: '+1 555 0123',
          role: 'VOLUNTEER',
        }));
        expect(tx.volunteerProfile.create).toHaveBeenCalledWith({
          data: {
            userId: 'volunteer-1',
            identificationInfo: dto.identificationInfo,
            hasVehicle: false,
            vehicleType: null,
            vehicleCapacity: null,
            verificationStatus: 'PENDING',
            isAvailable: false,
          },
        });
      });

      it('stores vehicle information only when the applicant says they have a vehicle', async () => {
        authRepository.findByEmailOrPhone.mockResolvedValue(null);
        const tx = {
          user: { create: jest.fn().mockResolvedValue({ id: 'volunteer-2', role: 'VOLUNTEER', email: 'v@example.com' }) },
          volunteerProfile: { create: jest.fn() },
        };
        prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
        await service.registerVolunteer({
          name: 'Volunteer',
          email: 'v@example.com',
          password: 'supersecret123',
          phone: '+1 555 0123',
          identificationInfo: 'In-person verification',
          hasVehicle: true,
          vehicleType: 'BICYCLE',
          vehicleCapacity: '2 boxes',
        });

        expect(tx.volunteerProfile.create).toHaveBeenCalledWith({
          data: expect.objectContaining({
            hasVehicle: true,
            vehicleType: 'BICYCLE',
            vehicleCapacity: '2 boxes',
            verificationStatus: 'PENDING',
            isAvailable: false,
          }),
        });
      });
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

    it('creates a recipient profile with food preferences without raising a food request', async () => {
      authRepository.findByEmailOrPhone.mockResolvedValue(null);
      const createdUser = {
        id: 'org-user-1',
        name: 'Sunshine Community Kitchen',
        email: 'kitchen@example.com',
        role: 'REGISTERED_ORGANISATION',
        passwordHash: 'bcrypt-hash',
      };
      const organisation = { id: 'organisation-1', name: createdUser.name };
      const tx = {
        user: { create: jest.fn().mockResolvedValue(createdUser) },
        centralNGO: {
          findFirst: jest.fn().mockResolvedValue(null),
          create: jest.fn().mockResolvedValue({ id: 'ngo-1' }),
        },
        registeredOrganisation: { create: jest.fn().mockResolvedValue(organisation) },
      };
      prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
      const dto: RegisterDto = {
        name: createdUser.name,
        email: createdUser.email,
        password: 'supersecret123',
        role: 'REGISTERED_ORGANISATION' as any,
        orgType: 'COMMUNITY_CENTRE',
        contactPerson: 'Taylor Green',
        phone: '+1 555 0100',
        address: '12 Main Street',
        capacity: 80,
        acceptedFoodTypes: ['VEG'],
        acceptedFoodCategories: ['COOKED_MEALS', 'PRODUCE'],
      };

      await service.register(dto);

      expect(tx.registeredOrganisation.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: createdUser.id,
          ngoId: 'ngo-1',
          name: createdUser.name,
          orgType: dto.orgType,
          contactPerson: dto.contactPerson,
          phone: dto.phone,
          address: dto.address,
          capacity: dto.capacity,
          acceptedFoodTypes: 'VEG',
          acceptedFoodCategories: 'COOKED_MEALS,PRODUCE',
        }),
      });
      expect(tx.centralNGO.create).toHaveBeenCalledWith({ data: {} });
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

    it('rejects login for a suspended account with the correct password', async () => {
      const passwordHash = await bcrypt.hash('correct-password-123', 4);
      authRepository.findByEmailOrPhone.mockResolvedValue({
        id: 'user-1',
        passwordHash,
        role: 'PLATFORM_ADMIN',
        status: 'SUSPENDED',
      });

      await expect(
        service.login({ identifier: 'admin@example.com', password: 'correct-password-123' }),
      ).rejects.toMatchObject({ message: 'Account is unavailable' });
      expect(jwtService.sign).not.toHaveBeenCalled();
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

  describe('password reset', () => {
    it('creates an audited request only for a public user without disclosing account existence', async () => {
      const create = jest.fn().mockResolvedValue({ id: 'reset-1' });
      const auditCreate = jest.fn().mockResolvedValue({ id: 'audit-1' });
      const tx = {
        passwordResetRequest: {
          findFirst: jest.fn().mockResolvedValue(null),
          create,
        },
        auditLog: { create: auditCreate },
      };
      prisma.user.findUnique = jest.fn().mockResolvedValue({ id: 'public-1', role: 'PUBLIC_USER' });
      prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));

      const result = await service.requestPasswordReset(' PUBLIC@EXAMPLE.COM ');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'public@example.com' },
        select: { id: true, role: true },
      });
      expect(create).toHaveBeenCalledWith({ data: { userId: 'public-1' }, select: { id: true } });
      expect(auditCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: 'PASSWORD_RESET_REQUESTED', userId: 'public-1' }),
      });
      expect(result.message).toMatch(/If an eligible public account matches/);
    });

    it('does not create a reset request for a non-public account', async () => {
      prisma.user.findUnique = jest.fn().mockResolvedValue({ id: 'donor-1', role: 'DONOR' });

      const result = await service.requestPasswordReset('donor@example.com');

      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(result.message).toMatch(/If an eligible public account matches/);
    });

    it('hashes the new password and consumes a valid reset code once', async () => {
      const token = 'a'.repeat(64);
      const findFirst = jest.fn().mockResolvedValue({ id: 'reset-1', userId: 'public-1' });
      const updateMany = jest.fn().mockResolvedValue({ count: 1 });
      const userUpdate = jest.fn().mockResolvedValue({});
      const auditCreate = jest.fn().mockResolvedValue({});
      const tx = {
        passwordResetRequest: { findFirst, updateMany },
        user: { update: userUpdate },
        auditLog: { create: auditCreate },
      };
      prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));

      const result = await service.completePasswordReset(token, 'StrongPassword123');

      expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining({
          tokenHash: expect.not.stringMatching(token),
          status: 'ISSUED',
        }),
      }));
      expect(updateMany).toHaveBeenCalledTimes(2);
      expect(userUpdate).toHaveBeenCalledWith({
        where: { id: 'public-1' },
        data: { passwordHash: expect.not.stringMatching('StrongPassword123') },
      });
      expect(auditCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: 'PASSWORD_RESET_COMPLETED', userId: 'public-1' }),
      });
      expect(result.message).toMatch(/Password updated/);
    });

    it('rejects an invalid or expired reset code', async () => {
      prisma.$transaction.mockImplementation(async (callback: any) => callback({
        passwordResetRequest: { findFirst: jest.fn().mockResolvedValue(null) },
      }));

      await expect(
        service.completePasswordReset('a'.repeat(64), 'StrongPassword123'),
      ).rejects.toMatchObject({ message: 'Reset code is invalid or expired.' });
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
