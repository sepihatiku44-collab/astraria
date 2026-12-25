import { z } from 'zod';

/** "https://game.example" is an origin. "*", a path or a trailing slash is not. */
function isOrigin(text: string): boolean {
  return /^https?:/.test(text) && URL.canParse(text) && new URL(text).origin === text;
}

/** Empty lines in .env mean "not set". Spaces around a value come from copying it. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() || undefined : value),
    schema.optional(),
  );

const ROLE = 'aetheria_server';

/**
 * The address that Supabase shows is for the role "postgres", which may do everything, with a gap for
 * the password. The game server signs in with its own role and that one's password.
 */
function withPassword(address: string, password: string): string {
  const url = new URL(address);
  const project = decodeURIComponent(url.username).split('.')[1];
  url.username = project ? `${ROLE}.${project}` : ROLE;
  url.password = password;
  return url.href;
}

const configSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().min(1).default('0.0.0.0'),
    PORT: z.coerce.number().int().min(0).max(65535).default(2567),
    ALLOWED_ORIGINS: z
      .string()
      .transform((text) =>
        text
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      )
      // Must be exact origins. "*" is refused on purpose.
      .pipe(
        z.array(z.string().refine(isOrigin, 'use only https://host or http://host:port')).min(1),
      ),
    /** A folder with the page. Then one server is enough for everything. */
    PAGE_DIR: optional(z.string()),
    /** Accounts. Without it anybody can sign in with a name, so only on your own computer. */
    SUPABASE_URL: optional(z.string().refine(isOrigin, 'use https://<project>.supabase.co')),
    /** Characters. Without it they are gone when the server stops. A secret: only in .env. */
    DATABASE_URL: optional(z.string().regex(/^postgres(ql)?:\/\//, 'use postgres://...')),
  })
  .extend({
    /** The password of the role aetheria_server, when it is not in DATABASE_URL. A secret. */
    DATABASE_PASSWORD: optional(z.string().min(12, 'use at least 12 characters')),
  })
  .superRefine(({ NODE_ENV, SUPABASE_URL, DATABASE_URL }, context) => {
    if (NODE_ENV !== 'production') return;
    for (const [name, value] of Object.entries({ SUPABASE_URL, DATABASE_URL }))
      if (!value)
        context.addIssue({ code: 'custom', path: [name], message: 'needed in production' });
  })
  .transform(({ DATABASE_PASSWORD, DATABASE_URL, ...config }, context) => {
    if (!DATABASE_URL) return { ...config, DATABASE_URL };
    if (!DATABASE_PASSWORD) return { ...config, DATABASE_URL };
    if (URL.canParse(DATABASE_URL))
      return { ...config, DATABASE_URL: withPassword(DATABASE_URL, DATABASE_PASSWORD) };
    context.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'use postgres://...' });
    return z.NEVER;
  });

export type ServerConfig = z.infer<typeof configSchema>;

/** Reads and checks environment variables. Stops the server with a clear message if one is wrong. */
export function readConfig(env: Record<string, string | undefined>): ServerConfig {
  // The hosting service tells us our own address
  const ownPage = env.RENDER_EXTERNAL_URL || 'http://localhost:5173';
  const result = configSchema.safeParse({ ALLOWED_ORIGINS: ownPage, ...env });
  if (!result.success) {
    throw new Error(`Invalid server configuration\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
