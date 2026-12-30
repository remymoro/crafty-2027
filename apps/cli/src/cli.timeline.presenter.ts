import type { TimelinePresenter } from '@crafty/core/application/messaging/timeline.presenter.js';
import type { Timeline } from '@crafty/core/domain/messaging/timeline.js';
import { writePosition } from '@crafty/shared/message-position.js';
import type { DefaultTimelinePresenter } from '@crafty/shared/timeline.default.presenter.js';

// Pour le terminal : un tableau, avec le temps écoulé.
export class CliTimelinePresenter implements TimelinePresenter {
  constructor(private readonly defaultTimelinePresenter: DefaultTimelinePresenter) {}

  show(timeline: Timeline): void {
    // L'id sert à répondre, modifier ou supprimer.
    const ids = timeline.data.map((message) => message.id);
    const lines = this.defaultTimelinePresenter.show(timeline);
    console.table(lines.map((line, index) => ({ id: ids[index], ...line })));

    if (timeline.next) {
      console.log(`Pour lire la suite, ajoute : --before ${writePosition(timeline.next)}`);
    }
  }
}
