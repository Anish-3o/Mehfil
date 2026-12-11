import request from 'supertest';
import { createApp } from '../src/app';
import { handleMessage } from '../src/bot/handleMessage';
import { sendText } from '../src/whatsapp/client';
import { sign, textMessage, webhookBody } from './helpers/webhook';

jest.mock('../src/bot/handleMessage');
jest.mock('../src/whatsapp/client');

const app = createApp();

const post = (body: string, signature?: string) => {
  const req = request(app).post('/api/webhook').set('Content-Type', 'application/json');
  return (signature ? req.set('X-Hub-Signature-256', signature) : req).send(body);
};

describe('GET /api/webhook (Meta verification)', () => {
  it('echoes the challenge when the verify token matches', async () => {
    const res = await request(app).get('/api/webhook').query({
      'hub.mode': 'subscribe',
      'hub.verify_token': 'test-verify-token',
      'hub.challenge': '12345',
    });
    expect(res.status).toBe(200);
    expect(res.text).toBe('12345');
  });

  it('refuses a wrong verify token', async () => {
    const res = await request(app)
      .get('/api/webhook')
      .query({ 'hub.mode': 'subscribe', 'hub.verify_token': 'wrong', 'hub.challenge': '12345' });
    expect(res.status).toBe(403);
  });
});

describe('POST /api/webhook', () => {
  it('rejects a call without a valid signature', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const body = webhookBody([textMessage('hi')]);
    expect((await post(body)).status).toBe(401);
    expect((await post(body, sign(body, 'not-the-secret'))).status).toBe(401);
    expect(handleMessage).not.toHaveBeenCalled();
  });

  it('handles each message in a signed call and answers 200', async () => {
    const body = webhookBody([textMessage('नमस्कार', 'm1'), textMessage('कसे आहात?', 'm2')]);
    const res = await post(body, sign(body));
    expect(res.status).toBe(200);
    expect(handleMessage).toHaveBeenCalledTimes(2);
    expect(jest.mocked(handleMessage).mock.calls[0][0]).toMatchObject({ id: 'm1', text: 'नमस्कार' });
  });

  it('answers 400 for a signed body that is not JSON', async () => {
    const body = 'not json';
    expect((await post(body, sign(body))).status).toBe(400);
  });

  it('still answers 200 and apologises when handling a message fails', async () => {
    jest.mocked(handleMessage).mockRejectedValueOnce(new Error('boom'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const body = webhookBody([textMessage('hi')]);
    const res = await post(body, sign(body));
    expect(res.status).toBe(200);
    expect(sendText).toHaveBeenCalledWith('919800000001', expect.stringContaining('माफ करा'));
  });
});

describe('GET /api/health', () => {
  it('reports the service is up', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', service: 'mehfil-api' });
  });
});
