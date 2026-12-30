import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import type { FastifyReply } from 'fastify';
import { MessageNotFoundError } from '../application/usecases/edit-message.usecase.js';
import type { TimelinePresenter } from '../application/timeline.presenter.js';
import type { Timeline } from '../domain/timeline.js';
import { createCrafty } from './create-crafty.js';
import { errorText } from './error-text.js';

// Pour l'API : du JSON brut. Le client choisira comment afficher la date.
class ApiTimelinePresenter implements TimelinePresenter {
  constructor(private readonly reply: FastifyReply) {}

  show(timeline: Timeline): void {
    this.reply.status(200).send(timeline.data);
  }
}

// Une erreur attendue : la requête est fausse, le serveur va bien.
const sendExpectedError = (reply: FastifyReply, error: Error) => {
  const statusCode = error instanceof MessageNotFoundError ? 404 : 400;
  return reply.status(statusCode).send({ statusCode, message: errorText(error) });
};

const crafty = createCrafty();
const api = Fastify({ logger: true });

// Fastify refuse la requête (400) s'il manque un de ces champs.
const required = (...fields: string[]) => ({
  type: 'object',
  required: fields,
  properties: Object.fromEntries(fields.map((field) => [field, { type: 'string' }])),
});

api.post<{ Body: { user: string; message: string } }>(
  '/post',
  { schema: { body: required('user', 'message') } },
  async (request, reply) => {
    const { user, message } = request.body;
    const result = await crafty.postMessage.handle({ id: randomUUID(), author: user, text: message });
    if (result.isErr()) {
      return sendExpectedError(reply, result.error);
    }
    return reply.status(201).send();
  },
);

api.post<{ Body: { messageId: string; message: string } }>(
  '/edit',
  { schema: { body: required('messageId', 'message') } },
  async (request, reply) => {
    const { messageId, message } = request.body;
    const result = await crafty.editMessage.handle({ messageId, text: message });
    if (result.isErr()) {
      return sendExpectedError(reply, result.error);
    }
    return reply.status(200).send();
  },
);

api.post<{ Body: { user: string; followee: string } }>(
  '/follow',
  { schema: { body: required('user', 'followee') } },
  async (request, reply) => {
    const { user, followee } = request.body;
    await crafty.followUser.handle({ user, userToFollow: followee });
    return reply.status(201).send();
  },
);

api.get<{ Querystring: { user: string } }>(
  '/view',
  { schema: { querystring: required('user') } },
  async (request, reply) => {
    await crafty.viewTimeline.handle({ user: request.query.user }, new ApiTimelinePresenter(reply));
    return reply;
  },
);

api.get<{ Querystring: { user: string } }>(
  '/wall',
  { schema: { querystring: required('user') } },
  async (request, reply) => {
    await crafty.viewWall.handle({ user: request.query.user }, new ApiTimelinePresenter(reply));
    return reply;
  },
);

api.addHook('onClose', () => crafty.close());

// Ctrl+C : terminer les requêtes en cours et fermer la base.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void api.close());
}

try {
  await api.listen({ port: 3000 });
} catch (error) {
  api.log.error(error);
  await api.close();
  process.exitCode = 1;
}
