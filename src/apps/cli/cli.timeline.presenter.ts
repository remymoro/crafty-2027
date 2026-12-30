import type { TimelinePresenter } from '../../application/timeline.presenter.js';
import type { Timeline } from '../../domain/timeline.js';
import type { DefaultTimelinePresenter } from '../timeline.default.presenter.js';

// Pour le terminal : un tableau, avec le temps écoulé.
export class CliTimelinePresenter implements TimelinePresenter {
  constructor(private readonly defaultTimelinePresenter: DefaultTimelinePresenter) {}

  show(timeline: Timeline): void {
    console.table(this.defaultTimelinePresenter.show(timeline));
  }
}
