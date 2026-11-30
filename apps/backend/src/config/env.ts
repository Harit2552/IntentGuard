import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '../../.env') });

const port = Number(process.env.PORT ?? 5000);
const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const jwtSecret = process.env.JWT_SECRET;
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !jwtSecret) {
  throw new Error('JWT_SECRET is required in production.');
}
const resolvedJwtSecret = jwtSecret ?? 'intentguard-development-only-secret';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

export { port, corsOrigin, resolvedJwtSecret, isProduction };
