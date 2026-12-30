type RequestHeaders = Record<string, string | string[] | undefined>;

// La requête vient-elle de notre site ? Le navigateur envoie le cookie tout seul :
// sans cette question, un autre site pourrait publier à la place de l'utilisateur (CSRF).
export const isSameOrigin = (headers: RequestHeaders): boolean => {
  const site = headers['sec-fetch-site'];
  if (site !== undefined) {
    return site === 'same-origin';
  }
  // Ancien navigateur : on compare l'adresse de départ et l'adresse demandée.
  const { origin, host } = headers;
  return typeof origin === 'string' && URL.canParse(origin) && new URL(origin).host === host;
};
