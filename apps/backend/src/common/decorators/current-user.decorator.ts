// Usage: handler(@CurrentUser() user: RequestUser). Relies on JwtAuthGuard having
// already attached `user` to the request via JwtStrategy.validate().
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest().user;
});
