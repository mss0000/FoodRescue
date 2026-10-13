import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { AuthRepository } from './auth.repository';
import { RegisterDto } from './dto/register.dto';
import { RegisterVolunteerDto } from './dto/register-volunteer.dto';
import { LoginDto } from './dto/login.dto';
import { PrismaService } from '../../database/prisma.service';

const SALT_ROUNDS = 10;
const RESET_REQUEST_MESSAGE =
  'If an eligible public account matches that email, a password reset request has been sent to the administrator.';

@Injectable()
export class AuthService {
  constructor(
    private authRepository: AuthRepository,
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.authRepository.findByEmailOrPhone(email);
    if (existing) throw new ConflictException('User with this email already exists');

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    
    // Create user and appropriate profile
    const user = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name: dto.name,
          email,
          passwordHash,
          role: dto.role,
        },
      });

      const ngo = await tx.centralNGO.findFirst();

      if (dto.role === 'DONOR') {
        await tx.donorProfile.create({
          data: {
            userId: newUser.id,
            donorType: 'RESTAURANT',
            organizationName: dto.name,
          },
        });
      } else if (dto.role === 'REGISTERED_ORGANISATION') {
        const recipientHub = ngo ?? await tx.centralNGO.create({ data: {} });

        await tx.registeredOrganisation.create({
          data: {
            userId: newUser.id,
            ngoId: recipientHub.id,
            name: dto.name,
            orgType: dto.orgType!,
            contactPerson: dto.contactPerson!,
            phone: dto.phone!,
            address: dto.address!,
            licenseInfo: dto.licenseInfo,
            capacity: dto.capacity!,
            acceptedFoodTypes: dto.acceptedFoodTypes!.join(','),
            acceptedFoodCategories: dto.acceptedFoodCategories!.join(','),
          },
        });
      } else if (dto.role === 'PUBLIC_USER') {
        await tx.publicUserProfile.create({
          data: {
            userId: newUser.id,
          },
        });
      }

      return newUser;
    });

    return this.buildAuthResponse(user.id, user.role, user.email, user);
  }

  async registerVolunteer(dto: RegisterVolunteerDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.authRepository.findByEmailOrPhone(email);
    if (existing) throw new ConflictException('User with this email already exists');
    const existingPhone = await this.authRepository.findByEmailOrPhone(dto.phone.trim());
    if (existingPhone) throw new ConflictException('User with this phone number already exists');

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name: dto.name,
          email,
          phone: dto.phone.trim(),
          passwordHash,
          role: 'VOLUNTEER',
        },
      });

      await tx.volunteerProfile.create({
        data: {
          userId: newUser.id,
          identificationInfo: dto.identificationInfo.trim(),
          hasVehicle: dto.hasVehicle,
          vehicleType: dto.hasVehicle ? dto.vehicleType : null,
          vehicleCapacity: dto.hasVehicle ? dto.vehicleCapacity?.trim() : null,
          verificationStatus: 'PENDING',
          isAvailable: false,
        },
      });

      return newUser;
    });

    return this.buildAuthResponse(user.id, user.role, user.email, user);
  }

  async login(dto: LoginDto) {
    const identifier = dto.identifier.trim();
    const user = await this.authRepository.findByEmailOrPhone(
      identifier.includes('@') ? identifier.toLowerCase() : identifier,
    );
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordOk) throw new UnauthorizedException('Invalid credentials');
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is unavailable');
    }

    return this.buildAuthResponse(user.id, user.role, user.email, user);
  }

  async getMe(userId: string) {
    const user = await this.authRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  async requestPasswordReset(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, role: true },
    });

    if (!user || user.role !== 'PUBLIC_USER') {
      return { message: RESET_REQUEST_MESSAGE };
    }

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.passwordResetRequest.findFirst({
        where: {
          userId: user.id,
          OR: [
            { status: 'PENDING' },
            { status: 'ISSUED', expiresAt: { gt: new Date() } },
          ],
        },
        select: { id: true },
      });
      if (existing) return;

      const request = await tx.passwordResetRequest.create({
        data: { userId: user.id },
        select: { id: true },
      });
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: 'PASSWORD_RESET_REQUESTED',
          entity: 'PasswordResetRequest',
          entityId: request.id,
          details: 'Public user requested a password reset.',
        },
      });
    });

    return { message: RESET_REQUEST_MESSAGE };
  }

  async completePasswordReset(token: string, password: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      const resetRequest = await tx.passwordResetRequest.findFirst({
        where: {
          tokenHash,
          status: 'ISSUED',
          expiresAt: { gt: now },
        },
        select: { id: true, userId: true },
      });
      if (!resetRequest) {
        throw new UnauthorizedException('Reset code is invalid or expired.');
      }

      const claimed = await tx.passwordResetRequest.updateMany({
        where: {
          id: resetRequest.id,
          tokenHash,
          status: 'ISSUED',
          expiresAt: { gt: now },
        },
        data: {
          status: 'COMPLETED',
          tokenHash: null,
          completedAt: now,
        },
      });
      if (claimed.count !== 1) {
        throw new UnauthorizedException('Reset code is invalid or expired.');
      }

      await tx.user.update({
        where: { id: resetRequest.userId },
        data: { passwordHash },
      });
      await tx.passwordResetRequest.updateMany({
        where: { userId: resetRequest.userId, status: 'PENDING' },
        data: { status: 'REJECTED' },
      });
      await tx.auditLog.create({
        data: {
          userId: resetRequest.userId,
          action: 'PASSWORD_RESET_COMPLETED',
          entity: 'PasswordResetRequest',
          entityId: resetRequest.id,
          details: 'Public user completed a one-time password reset.',
        },
      });
    });

    return { message: 'Password updated. Sign in with your new password.' };
  }

  private buildAuthResponse(userId: string, role: string, email: string, fullUser?: any) {
    const accessToken = this.jwtService.sign({ sub: userId, role, email });
    const safeUser = fullUser ? { ...fullUser } : { id: userId, role, email };
    delete safeUser.passwordHash;
    return { accessToken, user: safeUser };
  }
}
