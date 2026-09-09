// Single config object loaded by @nestjs/config (ConfigModule.forRoot({ load: [configuration] })).
// Read anywhere with: constructor(private config: ConfigService) { this.config.get('jwt.secret') }
export const configuration = () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  database: {
    url: process.env.DATABASE_URL,
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  uploads: {
    provider: process.env.UPLOADS_PROVIDER || 'local', // 'local' | 's3'
    bucket: process.env.UPLOADS_BUCKET || '',
  },
});
