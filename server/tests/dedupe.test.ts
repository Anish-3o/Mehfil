import { claimMessage } from '../src/bot/dedupe';
import { ProcessedMessage } from '../src/models/ProcessedMessage';

jest.mock('../src/models/ProcessedMessage', () => ({ ProcessedMessage: { create: jest.fn() } }));

describe('claimMessage', () => {
  it('claims a new message id', async () => {
    jest.mocked(ProcessedMessage.create).mockResolvedValue({} as never);
    await expect(claimMessage('wamid.1')).resolves.toBe(true);
    expect(ProcessedMessage.create).toHaveBeenCalledWith({ _id: 'wamid.1' });
  });

  it('refuses an id that is already stored (duplicate key)', async () => {
    jest
      .mocked(ProcessedMessage.create)
      .mockRejectedValue(Object.assign(new Error('dup'), { code: 11000 }));
    await expect(claimMessage('wamid.1')).resolves.toBe(false);
  });

  it('passes on other database errors', async () => {
    jest.mocked(ProcessedMessage.create).mockRejectedValue(new Error('db down'));
    await expect(claimMessage('wamid.1')).rejects.toThrow('db down');
  });
});
