import { z } from 'zod';

/** "https://game.example" is an origin. "*", a path or a trailing slash is not. */
function isOrigin(text: string): boolean {
  return /^https?:/.test(text) && URL.canParse(text) && new URL(text).origin === text;
}

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(0).max(65535).default(2567),
  ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((text) =>
      text
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    // Must be exact origins. "*" is refused on purpose.
    .pipe(z.array(z.string().refine(isOrigin, 'use only https://host or http://host:port')).min(1)),
});

export type ServerConfig = z.infer<typeof configSchema>;

/** Reads and checks environment variables. Stops the server with a clear message if one is wrong. */
export function readConfig(env: Record<string, string | undefined>): ServerConfig {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid server configuration\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
