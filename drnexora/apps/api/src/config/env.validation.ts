// src/config/env.validation.ts
/**
 * Startup environment validation.
 *
 * Called by ConfigModule.forRoot({ validate }) in AppModule.
 * Throws descriptive errors at bootstrap if any required variable is missing
 * or malformed — prevents silent runtime failures.
 *
 * No external dependencies required (plain TypeScript, no Joi/Zod needed
 * since ConfigModule accepts a plain validate function).
 */

export interface EnvironmentVariables {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_REFRESH_SECRET: string;
  REDIS_URL: string;
  FRONTEND_URL: string;
  CORS_ORIGIN?: string;
}

const REQUIRED: Array<{ key: keyof EnvironmentVariables; minLength?: number; description: string }> = [
  {
    key: 'DATABASE_URL',
    minLength: 10,
    description: 'PostgreSQL connection string (postgresql://user:pass@host:port/db)',
  },
  {
    key: 'JWT_SECRET',
    minLength: 32,
    description: 'JWT access token secret (min 32 chars — use: openssl rand -hex 32)',
  },
  {
    key: 'JWT_REFRESH_SECRET',
    minLength: 32,
    description: 'JWT refresh token secret (min 32 chars — use: openssl rand -hex 32)',
  },
];

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const errors: string[] = [];

  for (const { key, minLength, description } of REQUIRED) {
    const value = config[key];
    if (!value || typeof value !== 'string' || value.trim() === '') {
      errors.push(`  ✗ ${key} is required — ${description}`);
      continue;
    }
    if (minLength && value.length < minLength) {
      errors.push(
        `  ✗ ${key} is too short (${value.length} chars, minimum ${minLength}) — ${description}`,
      );
    }
  }

  // NODE_ENV validation
  const nodeEnv = config['NODE_ENV'] as string | undefined;
  const validEnvs = ['development', 'production', 'test'];
  if (nodeEnv && !validEnvs.includes(nodeEnv)) {
    errors.push(`  ✗ NODE_ENV must be one of: ${validEnvs.join(', ')} (got: "${nodeEnv}")`);
  }

  // PORT must be numeric if set
  const port = config['PORT'];
  if (port !== undefined && isNaN(Number(port))) {
    errors.push(`  ✗ PORT must be a valid port number (got: "${port as string}")`);
  }

  if (errors.length > 0) {
    const message = [
      '',
      '═══════════════════════════════════════════════════════════',
      '  DrNexora API — STARTUP FAILED: Missing environment variables',
      '═══════════════════════════════════════════════════════════',
      '',
      errors.join('\n'),
      '',
      '  Copy apps/api/.env.example → apps/api/.env and fill in values.',
      '  See README.md for setup instructions.',
      '',
      '═══════════════════════════════════════════════════════════',
      '',
    ].join('\n');

    throw new Error(message);
  }

  return {
    NODE_ENV: (nodeEnv as EnvironmentVariables['NODE_ENV']) ?? 'development',
    PORT: Number(config['PORT'] ?? 4000),
    DATABASE_URL: config['DATABASE_URL'] as string,
    JWT_SECRET: config['JWT_SECRET'] as string,
    JWT_REFRESH_SECRET: config['JWT_REFRESH_SECRET'] as string,
    REDIS_URL: (config['REDIS_URL'] as string | undefined) ?? '',
    FRONTEND_URL: (config['FRONTEND_URL'] as string | undefined) ?? 'http://localhost:5173',
    CORS_ORIGIN: config['CORS_ORIGIN'] as string | undefined,
  };
}
