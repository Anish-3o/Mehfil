import { companionReply } from '../src/ai/companion';
import { isSarvamConfigured, synthesize, transcribe } from '../src/ai/sarvam';
import { claimMessage } from '../src/bot/dedupe';
import { handleMessage } from '../src/bot/handleMessage';
import { downloadMedia, sendAudio, sendText } from '../src/whatsapp/client';
import type { IncomingMessage } from '../src/whatsapp/parser';

jest.mock('../src/ai/companion');
jest.mock('../src/ai/sarvam');
jest.mock('../src/bot/dedupe');
jest.mock('../src/whatsapp/client');

const USER = '919800000001';
const text = (body: string): IncomingMessage => ({
  id: 'm1',
  waId: USER,
  type: 'text',
  text: body,
});
const voice: IncomingMessage = {
  id: 'v1',
  waId: USER,
  type: 'audio',
  mediaId: 'MEDIA_1',
  mimeType: 'audio/ogg; codecs=opus',
};

beforeEach(() => {
  jest.mocked(claimMessage).mockResolvedValue(true);
  jest.mocked(isSarvamConfigured).mockReturnValue(true);
  jest.mocked(companionReply).mockResolvedValue('नमस्कार आजी! आज दिवस कसा गेला?');
  jest.mocked(downloadMedia).mockResolvedValue({ data: Buffer.from('ogg'), mimeType: 'audio/ogg' });
  jest.mocked(transcribe).mockResolvedValue('नमस्कार');
  jest.mocked(synthesize).mockResolvedValue(Buffer.from('mp3'));
});

describe('handleMessage', () => {
  it('ignores a message that was already handled', async () => {
    jest.mocked(claimMessage).mockResolvedValue(false);
    await handleMessage(text('hi'));
    expect(companionReply).not.toHaveBeenCalled();
    expect(sendText).not.toHaveBeenCalled();
  });

  it('answers a text message with a Marathi text reply', async () => {
    await handleMessage(text('नमस्कार'));
    expect(companionReply).toHaveBeenCalledWith('नमस्कार', 'mr');
    expect(sendText).toHaveBeenCalledWith(USER, 'नमस्कार आजी! आज दिवस कसा गेला?');
    expect(sendAudio).not.toHaveBeenCalled();
  });

  it('answers a voice note with text and a voice reply', async () => {
    await handleMessage(voice);
    expect(downloadMedia).toHaveBeenCalledWith('MEDIA_1');
    expect(transcribe).toHaveBeenCalledWith({
      audio: Buffer.from('ogg'),
      mimeType: 'audio/ogg',
      language: 'mr',
    });
    expect(companionReply).toHaveBeenCalledWith('नमस्कार', 'mr');
    expect(sendText).toHaveBeenCalledWith(USER, 'नमस्कार आजी! आज दिवस कसा गेला?');
    expect(synthesize).toHaveBeenCalledWith('नमस्कार आजी! आज दिवस कसा गेला?', 'mr');
    expect(sendAudio).toHaveBeenCalledWith(USER, Buffer.from('mp3'), 'audio/mpeg');
  });

  it('asks to repeat when nothing was heard', async () => {
    jest.mocked(transcribe).mockResolvedValue('');
    await handleMessage(voice);
    expect(companionReply).not.toHaveBeenCalled();
    expect(sendText).toHaveBeenCalledWith(USER, expect.stringContaining('ऐकू आलं नाही'));
  });

  it('asks to type when voice is not set up', async () => {
    jest.mocked(isSarvamConfigured).mockReturnValue(false);
    await handleMessage(voice);
    expect(downloadMedia).not.toHaveBeenCalled();
    expect(sendText).toHaveBeenCalledWith(USER, expect.stringContaining('लिहून पाठवा'));
  });

  it('keeps the text reply when the voice reply fails', async () => {
    jest.mocked(synthesize).mockRejectedValue(new Error('voice down'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(handleMessage(voice)).resolves.toBeUndefined();
    expect(sendText).toHaveBeenCalledWith(USER, 'नमस्कार आजी! आज दिवस कसा गेला?');
    expect(sendAudio).not.toHaveBeenCalled();
  });

  it('explains what it understands when sent a photo or an empty text', async () => {
    await handleMessage({ id: 'p1', waId: USER, type: 'image', mediaId: 'IMG' });
    await handleMessage(text('   '));
    expect(sendText).toHaveBeenCalledTimes(2);
    expect(jest.mocked(sendText).mock.calls[0][1]).toContain('व्हॉइस नोट');
    expect(companionReply).not.toHaveBeenCalled();
  });
});
