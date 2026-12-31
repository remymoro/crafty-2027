import type { FastifyReply } from 'fastify';
import type { TimelinePresenter } from '@crafty/core/application/messaging/timeline.presenter.js';
import type { Timeline } from '@crafty/core/domain/messaging/timeline.js';
import { writePosition } from '@crafty/shared/message-position.js';

// Une page du mur. next vaut null à la fin ; sinon, on le renvoie dans ?before=
// Le site lit cette forme : si elle change, adapter aussi apps/web/src/app/wall/wall.page.ts et message-card.ts
export class ApiWallPresenter implements TimelinePresenter {
  constructor(private readonly reply: FastifyReply) {}

  show(timeline: Timeline): void {
    this.reply.status(200).send({
      messages: timeline.data,
      next: timeline.next ? writePosition(timeline.next) : null,
    });
  }
}
