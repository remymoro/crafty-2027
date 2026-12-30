import type { FastifyReply } from 'fastify';
import type { TimelinePresenter } from '@crafty/core/application/timeline.presenter.js';
import type { Timeline } from '@crafty/core/domain/timeline.js';

// Pour l'API : du JSON brut. Le client choisira comment afficher la date.
export class ApiTimelinePresenter implements TimelinePresenter {
  constructor(private readonly reply: FastifyReply) {}

  show(timeline: Timeline): void {
    this.reply.status(200).send(timeline.data);
  }
}
