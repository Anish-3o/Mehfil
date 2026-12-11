import { parseWebhook } from '../src/whatsapp/parser';
import { textMessage, voiceMessage, webhookBody } from './helpers/webhook';

const parse = (messages: Record<string, unknown>[]) =>
  parseWebhook(JSON.parse(webhookBody(messages)));

describe('parseWebhook', () => {
  it('reads a text message with the sender name', () => {
    expect(parse([textMessage('नमस्कार')])).toEqual([
      {
        id: 'wamid.text1',
        waId: '919800000001',
        type: 'text',
        text: 'नमस्कार',
        profileName: 'Kamla',
      },
    ]);
  });

  it('reads a voice note', () => {
    const [msg] = parse([voiceMessage()]);
    expect(msg).toMatchObject({
      type: 'audio',
      mediaId: 'MEDIA_1',
      mimeType: 'audio/ogg; codecs=opus',
    });
  });

  it('treats an audio file sent as a document as audio', () => {
    const [msg] = parse([
      { from: '1', id: 'd1', type: 'document', document: { id: 'M2', mime_type: 'audio/mpeg' } },
    ]);
    expect(msg).toMatchObject({ type: 'audio', mediaId: 'M2' });
  });

  it('reads a tapped reply button and a list row', () => {
    const [button, row] = parse([
      {
        from: '1',
        id: 'b1',
        type: 'interactive',
        interactive: { button_reply: { id: 'yes', title: 'हो' } },
      },
      {
        from: '1',
        id: 'l1',
        type: 'interactive',
        interactive: { list_reply: { id: 'quiz', title: 'Quiz' } },
      },
    ]);
    expect(button).toMatchObject({ type: 'text', text: 'हो', buttonId: 'yes' });
    expect(row).toMatchObject({ type: 'text', text: 'Quiz', buttonId: 'quiz' });
  });

  it('reads a template quick reply', () => {
    const [msg] = parse([
      { from: '1', id: 't1', type: 'button', button: { text: '✅ Given', payload: 'taken:40' } },
    ]);
    expect(msg).toMatchObject({ type: 'text', text: '✅ Given', buttonId: 'taken:40' });
  });

  it('ignores status updates, messages without a sender and malformed payloads', () => {
    const statusOnly = {
      entry: [{ changes: [{ value: { statuses: [{ id: 'x', status: 'read' }] } }] }],
    };
    expect(parseWebhook(statusOnly)).toEqual([]);
    expect(parse([{ id: 'no-sender', type: 'text', text: { body: 'hi' } }])).toEqual([]);
    expect(parseWebhook(null)).toEqual([]);
    expect(parseWebhook('nonsense')).toEqual([]);
  });
});
