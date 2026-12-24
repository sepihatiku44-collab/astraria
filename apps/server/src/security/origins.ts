export interface OriginPolicy {
  isAllowed(origin: string | null): boolean;
  corsHeaders(origin: string | null): Record<string, string>;
}

/**
 * Decides which websites may talk to this server from a browser.
 * Colyseus accepts every website by default, so this replaces its rule.
 *
 * Requests without an Origin come from tools and monitoring, not from a web page. They pass here;
 * identity is checked by the token of the player, never by Origin.
 */
export function createOriginPolicy(allowedOrigins: readonly string[]): OriginPolicy {
  const allowed = new Set(allowedOrigins);
  return {
    isAllowed: (origin) => origin === null || allowed.has(origin),
    corsHeaders: (origin) => ({
      // Another website gets an origin that is not its own, so its browser blocks the answer
      'Access-Control-Allow-Origin':
        origin !== null && allowed.has(origin) ? origin : (allowedOrigins[0] ?? 'null'),
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Max-Age': '600',
      Vary: 'Origin',
    }),
  };
}
