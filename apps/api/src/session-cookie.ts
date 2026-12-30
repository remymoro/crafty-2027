// « __Host- » : le navigateur exige HTTPS et refuse que ce cookie vienne d'un autre sous-domaine.
const NAME = '__Host-crafty';

// HttpOnly : le JavaScript de la page ne peut pas lire le jeton.
export const sessionCookie = (token: string, expiresAt: Date): string =>
  `${NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=${expiresAt.toUTCString()}`;

// Une date passée demande au navigateur d'effacer le cookie.
export const emptySessionCookie = (): string => sessionCookie('', new Date(0));

export const readSessionCookie = (cookies = ''): string | undefined => {
  const prefix = `${NAME}=`;
  const cookie = cookies.split('; ').find((each) => each.startsWith(prefix));
  return cookie?.slice(prefix.length) || undefined;
};
