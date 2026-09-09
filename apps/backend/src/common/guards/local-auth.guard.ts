// Pairs with strategies/local.strategy.ts — used only on the login route if you want
// passport to run the identifier/password check instead of doing it by hand in
// auth.service.ts. Optional; auth.service.ts currently checks the password itself.
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
