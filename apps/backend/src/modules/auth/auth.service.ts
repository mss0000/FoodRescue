import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthRepository } from './auth.repository';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { PrismaService } from '../../database/prisma.service';
import { UserRole } from '../../common/enums';

const SALT_ROUNDS = 10;

// Roles that can be impersonated through the demo quick-login endpoint.
//
// PLATFORM_ADMIN is deliberately EXCLUDED. Administrators act on real records
// (suspending users, reading the audit ledger), so they are never impersonated
// by a demonstration shortcut — they sign in through the dedicated administrator
// panel with real credentials. This keeps demo mode from ever granting an
// administrative session.
const DEMO_ROLES = new Set<string>(
  Object.values(UserRole).filter((role) => role !== UserRole.PLATFORM_ADMIN),
);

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
        if (ngo) {
          await tx.registeredOrganisation.create({
            data: {
              userId: newUser.id,
              ngoId: ngo.id,
              name: dto.name,
              contactPerson: dto.name,
              address: 'Registered Address',
            },
          });
        }
      } else if (dto.role === 'VOLUNTEER') {
        await tx.volunteerProfile.create({
          data: {
            userId: newUser.id,
            hasVehicle: true,
            vehicleType: 'CAR',
            verificationStatus: 'VERIFIED',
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

  async login(dto: LoginDto) {
    const identifier = dto.identifier.trim();
    const user = await this.authRepository.findByEmailOrPhone(
      identifier.includes('@') ? identifier.toLowerCase() : identifier,
    );
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordOk) throw new UnauthorizedException('Invalid credentials');

    return this.buildAuthResponse(user.id, user.role, user.email, user);
  }

  async quickLogin(role: string) {
    if (process.env.ENABLE_DEMO_AUTH !== 'true') {
      throw new ForbiddenException(
        'Demo authentication is disabled. Set ENABLE_DEMO_AUTH="true" in apps/backend/.env (local development only).',
      );
    }

    if (!DEMO_ROLES.has(role)) {
      throw new BadRequestException(`Unknown role: ${role}`);
    }

    // Never fall back to an arbitrary user: doing so handed back a session for a
    // DIFFERENT role than the one requested (privilege confusion). If the seeded
    // account for this role does not exist, fail loudly.
    const user = await this.authRepository.findFirstByRole(role);
    if (!user) {
      throw new NotFoundException(
        `No demo account found for role ${role}. Run "npm --prefix apps/backend run seed" to create it.`,
      );
    }

    return this.buildAuthResponse(user.id, user.role, user.email, user);
  }

  async getMe(userId: string) {
    const user = await this.authRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  private buildAuthResponse(userId: string, role: string, email: string, fullUser?: any) {
    const accessToken = this.jwtService.sign({ sub: userId, role, email });
    const safeUser = fullUser ? { ...fullUser } : { id: userId, role, email };
    delete safeUser.passwordHash;
    return { accessToken, user: safeUser };
  }
}
