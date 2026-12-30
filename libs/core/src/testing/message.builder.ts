import { Message } from '../domain/messaging/message.js';

type MessageProps = {
  id?: string;
  author?: string;
  text?: string;
  publishedAt?: Date;
  replyTo?: string;
};

// Fabrique un message de test : on ne précise que ce qui compte pour le test.
export const messageBuilder = ({
  id = 'message-id',
  author = 'Author',
  text = 'some text',
  publishedAt = new Date('2023-02-08T15:00:00.000Z'),
  replyTo,
}: MessageProps = {}) => {
  const props = { id, author, text, publishedAt, replyTo };

  return {
    withId: (id: string) => messageBuilder({ ...props, id }),
    authoredBy: (author: string) => messageBuilder({ ...props, author }),
    withText: (text: string) => messageBuilder({ ...props, text }),
    publishedAt: (publishedAt: Date) => messageBuilder({ ...props, publishedAt }),
    replyingTo: (replyTo: string) => messageBuilder({ ...props, replyTo }),
    build: (): Message => Message.fromData(props),
  };
};
