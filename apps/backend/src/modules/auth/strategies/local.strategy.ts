// Optional passport strategy for the login route, as an alternative to checking the
// password by hand inside auth.service.ts. Wire in with LocalAuthGuard on POST /auth/login
// if you'd rather passport own this step; otherwise this file can stay unused.
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import * as bcrypt from 'bcryptjs';
import { AuthRepository } from '../auth.repository';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  constructor(private authRepository: AuthRepository) {
    super({ usernameField: 'identifier', passwordField: 'password' });
  }

  async validate(identifier: string, password: string) {
    const user = await this.authRepository.findByEmailOrPhone(identifier);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) throw new UnauthorizedException('Invalid credentials');

    return { userId: user.id, role: user.role, email: user.email };
  }
}
