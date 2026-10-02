// TODO: this is a placeholder. Mock AuthRepository + JwtService and test
// register()/login() behavior (conflict on duplicate email, wrong password -> 401, etc.)
describe('AuthService', () => {
  it.todo('registers a new user and returns an access token');
  it.todo('throws ConflictException when email or phone already exists');
  it.todo('throws UnauthorizedException on wrong password');
});
