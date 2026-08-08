import { loadRsaJwtKeys } from '../modules/auth/jwt-keys.util';

export default () => {
  const rsaKeys = loadRsaJwtKeys();

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: parseInt(process.env.PORT ?? '3000', 10),
    apiPrefix: process.env.API_PREFIX ?? 'api/v1',
    database: {
      host: process.env.DATABASE_HOST,
      port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
      username: process.env.DATABASE_USER,
      password: process.env.DATABASE_PASSWORD,
      name: process.env.DATABASE_NAME,
      ssl: process.env.DATABASE_SSL === 'true',
      logging: process.env.DATABASE_LOGGING === 'true',
    },
    jwt: {
      privateKey: rsaKeys.privateKeyPem,
      publicKey: rsaKeys.publicKeyPem,
      keyId: rsaKeys.keyId,
      issuer: process.env.JWT_ISSUER ?? 'nestjs-template',
      accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
      refreshCookieName: process.env.JWT_REFRESH_COOKIE_NAME ?? 'refresh_token',
    },
    cors: {
      origins: (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
      credentials: process.env.CORS_CREDENTIALS !== 'false',
    },
    throttle: {
      ttl: parseInt(process.env.THROTTLE_TTL_MS ?? '60000', 10),
      limit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
    },
    cookie: {
      secure: process.env.COOKIE_SECURE === 'true',
      sameSite: (process.env.COOKIE_SAME_SITE ?? 'lax') as
        | 'strict'
        | 'lax'
        | 'none',
    },
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '12', 10),
    swaggerEnabled: process.env.SWAGGER_ENABLED !== 'false',
    shutdown: {
      drainMs: parseInt(process.env.SHUTDOWN_DRAIN_MS ?? '0', 10),
    },
  };
};
