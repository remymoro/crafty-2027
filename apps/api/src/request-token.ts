import type { IncomingHttpHeaders } from 'node:http';
import { readBearerToken } from './bearer-token.js';
import { readSessionCookie } from './session-cookie.js';

// Le jeton vient de l'en-tête (programmes) ou, à défaut, du cookie (navigateur).
export const readRequestToken = (
  headers: IncomingHttpHeaders,
): { token: string; fromCookie: boolean } | undefined => {
  if (headers.authorization) {
    const token = readBearerToken(headers.authorization);
    return token ? { token, fromCookie: false } : undefined;
  }
  const token = readSessionCookie(headers.cookie);
  return token ? { token, fromCookie: true } : undefined;
};
