// En développement, le site appelle /api et cette règle l'envoie vers l'API.
export default {
  '/api': {
    target: `http://localhost:${process.env.API_PORT ?? 3000}`,
    pathRewrite: { '^/api': '' },
  },
};
