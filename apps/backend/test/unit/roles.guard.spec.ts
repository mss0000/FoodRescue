import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { UserRole } from '../../src/common/enums';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: { getAllAndOverride: jest.Mock };

  const makeContext = (user?: { role: string }) =>
    ({
      getHandler: () => function () {},
      getClass: () => class TestController {},
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('allows the request when no @Roles metadata is declared', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(makeContext({ role: 'PUBLIC_USER' }))).toBe(true);
    // Read from both handler and class level.
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Array),
    );
  });

  it('allows the request when the user role is in the required list', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN]);

    expect(guard.canActivate(makeContext({ role: UserRole.PLATFORM_ADMIN }))).toBe(true);
  });

  it('rejects the request when the user role is not required', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.CENTRAL_NGO]);

    expect(guard.canActivate(makeContext({ role: UserRole.DONOR }))).toBe(false);
  });

  it('rejects the request when there is no user on the request but roles are required', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.DONOR]);

    expect(guard.canActivate(makeContext(undefined))).toBe(false);
  });
});
