import { blockedNames, isKnownLook, progressContent } from '@astraria/content/progress';
import { createHandler } from './http';
import { answer } from './service';
import { accountOf, createDatabase } from './supabase';

/** The Edge Function "game". Supabase runs it in Deno. */
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): void;
};

function need(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** Supabase gives the keys to the function by itself. Nobody has to copy them. */
function secretKey(): string {
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
  return keys.default ?? Deno.env.get('SUPABASE_SECRET_KEY') ?? need('SUPABASE_SERVICE_ROLE_KEY');
}

const supabase = { url: need('SUPABASE_URL'), secretKey: secretKey() };
const database = createDatabase(supabase);
const content = { ...progressContent, blockedNames, isKnownLook };

// A real project answers no page until its address is listed
const isLocal = !supabase.url.startsWith('https://');
const listed = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

Deno.serve(
  createHandler({
    allowedOrigins: isLocal && listed.length === 0 ? 'all' : listed,
    accountOf: (token) => accountOf(token, supabase),
    answer: (accountId, body) => answer(accountId, body, { database, content }),
  }),
);
