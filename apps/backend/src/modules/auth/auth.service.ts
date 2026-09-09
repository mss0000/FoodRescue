// FR1 + FR2 — registration, login, JWT issuance. Passwords hashed with bcrypt
// (security non-functional requirement).
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthRepository } from './auth.repository';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private authRepository: AuthRepository,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.authRepository.findByEmailOrPhone(dto.email);
    if (existing) throw new ConflictException('User with this email or phone already exists');

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.authRepository.createUser({
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      passwordHash,
      role: dto.role,
    });

    // TODO: based on dto.role, also create DonorProfile / VolunteerProfile / etc.
    // (delegate to DonorsService / VolunteersService rather than reaching into Prisma here)
    return this.buildAuthResponse(user.id, user.role, user.email);
  }

  async login(dto: LoginDto) {
    const user = await this.authRepository.findByEmailOrPhone(dto.identifier);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordOk) throw new UnauthorizedException('Invalid credentials');

    return this.buildAuthResponse(user.id, user.role, user.email);
  }

  private buildAuthResponse(userId: string, role: string, email: string) {
    const accessToken = this.jwtService.sign({ sub: userId, role, email });
    return { accessToken, user: { id: userId, role, email } };
  }

  // TODO: refreshToken(), logout() (blacklist current token in Redis until it expires)
}
