// L'en-tête attendu est « Authorization: Bearer <jeton> ».
export const readBearerToken = (authorization = ''): string | undefined =>
  /^Bearer (\S+)$/i.exec(authorization)?.[1];
