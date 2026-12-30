import type { Timeline } from '../../domain/messaging/timeline.js';

// Le cas d'usage donne la timeline. Celui qui l'appelle décide comment la montrer.
export interface TimelinePresenter {
  show(timeline: Timeline): void;
}
