import { ProcessedMessage } from '../models/ProcessedMessage';

const DUPLICATE_KEY = 11000;

/**
 * Returns true the first time a message id is seen, false for repeat deliveries.
 * Inserting (instead of "find, then insert") makes this safe when two deliveries
 * of the same message arrive at the same moment: only one insert can succeed.
 */
export async function claimMessage(messageId: string): Promise<boolean> {
  try {
    await ProcessedMessage.create({ _id: messageId });
    return true;
  } catch (err) {
    if ((err as { code?: number }).code === DUPLICATE_KEY) return false;
    throw err;
  }
}
