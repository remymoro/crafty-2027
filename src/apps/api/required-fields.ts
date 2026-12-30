// Fastify refuse la requête (400) s'il manque un de ces champs.
export const required = (...fields: string[]) => ({
  type: 'object',
  required: fields,
  properties: Object.fromEntries(fields.map((field) => [field, { type: 'string' }])),
});
