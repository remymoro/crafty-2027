import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

// Pose une question sans afficher ce qui est tapé.
// Un mot de passe écrit dans la commande resterait dans l'historique du terminal.
export const askHiddenText = async (question: string): Promise<string> => {
  const silentOutput = new Writable({ write: (_chunk, _encoding, done) => done() });
  const terminal = createInterface({
    input: process.stdin,
    output: silentOutput,
    terminal: process.stdin.isTTY,
  });
  const interruption = new AbortController();
  terminal.once('SIGINT', () => interruption.abort());

  process.stdout.write(question);
  try {
    return await terminal.question('', { signal: interruption.signal });
  } finally {
    terminal.close();
    process.stdout.write('\n');
  }
};
