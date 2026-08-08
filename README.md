# NestJS Enterprise API Template

Secure NestJS API template for cloud deployment.

## Features

- NestJS 11 with TypeScript (strict)
- Winston structured logging
- Helmet, CORS, compression
- Request ID middleware
- Request/response logging interceptor
- JWT access tokens + httpOnly refresh cookies
- Role-based access control (admin/user)
- TypeORM + PostgreSQL with migrations
- Rate limiting
- Global validation and exception handling
- Health checks
- Swagger docs
- Docker Compose for PostgreSQL

## Quick start

```bash
cp .env.example .env
docker compose up -d
npm install
npm run migration:run
npm run start:dev
```

API base path: `http://localhost:3000/api/v1`  
Swagger: `http://localhost:3000/api/v1/docs`

## Auth model

- **Access token**: short-lived JWT signed with **RS256** (RSA private key)
- **Public keys**: `GET /.well-known/jwks.json` (JWKS)
- **Refresh token**: opaque UUID cookie (`httpOnly`, `Secure` in production)
- Refresh tokens are stored as SHA-256 hashes in PostgreSQL
- Roles: `user`, `admin`

Generate local RSA keys:

```bash
npm run jwt:keys
```

Set `JWT_PRIVATE_KEY_PATH` / `JWT_PUBLIC_KEY_PATH` (or inline PEM via `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY`).

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/.well-known/jwks.json` | Public | RSA public keys (JWKS) |
| POST | `/api/v1/auth/register` | Public | Create account |
| POST | `/api/v1/auth/login` | Public | Login |
| POST | `/api/v1/auth/refresh` | Cookie | Rotate tokens |
| POST | `/api/v1/auth/logout` | Cookie | Revoke refresh token |
| GET | `/api/v1/users/me` | JWT | Current user |
| GET | `/api/v1/users` | JWT + admin | List users |
| GET | `/api/v1/health` | Public | Liveness + DB |

## Migrations

```bash
npm run migration:generate -- src/database/migrations/Name
npm run migration:run
npm run migration:revert
```

## Graceful shutdown (ECS)

Nest listens for `SIGTERM` / `SIGINT` via `enableShutdownHooks()`.

On signal:
1. Mark the process as draining (`/health/ready` returns 503).
2. Wait `SHUTDOWN_DRAIN_MS` so the load balancer can stop sending traffic.
3. Close the HTTP server and TypeORM connections, then exit.

ECS tips:
- Point the target group health check at `/api/v1/health/ready`.
- Set `SHUTDOWN_DRAIN_MS` >= ALB deregistration delay.
- Set task `stopTimeout` higher than drain time (example: drain 30s, stopTimeout 45s).
- Keep the container CMD as `node dist/main.js` (not `npm`) so SIGTERM reaches Node.

## Production notes

1. Store RSA private keys in a secrets manager. Expose only JWKS publicly.
2. Set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=strict` (or `none` with HTTPS).
3. Set `DATABASE_SSL=true` for managed Postgres.
4. Restrict `CORS_ORIGINS` to known frontends.
5. Set `SWAGGER_ENABLED=false` unless docs are required.
6. Run migrations before app start: `npm run migration:run`.
7. For ECS, configure `SHUTDOWN_DRAIN_MS` and a matching `stopTimeout`.
