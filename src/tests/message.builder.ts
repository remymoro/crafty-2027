import { MessageText } from '../message.js';
import type { Message } from '../message.js';

// Fabrique un message de test : on ne précise que ce qui compte pour le test.
export const messageBuilder = ({
  id = 'message-id',
  author = 'Author',
  text = 'some text',
  publishedAt = new Date('2023-02-08T15:00:00.000Z'),
}: { id?: string; author?: string; text?: string; publishedAt?: Date } = {}) => {
  const props = { id, author, text, publishedAt };

  return {
    withId: (id: string) => messageBuilder({ ...props, id }),
    authoredBy: (author: string) => messageBuilder({ ...props, author }),
    withText: (text: string) => messageBuilder({ ...props, text }),
    publishedAt: (publishedAt: Date) => messageBuilder({ ...props, publishedAt }),
    build: (): Message => ({ ...props, text: MessageText.of(props.text) }),
  };
};
