import { verifySignature } from '../src/whatsapp/signature';
import { sign } from './helpers/webhook';

describe('verifySignature', () => {
  const body = Buffer.from('{"hello":"world"}');

  it('accepts a body signed with the app secret', () => {
    expect(verifySignature(body, sign(body.toString(), 'secret'), 'secret')).toBe(true);
  });

  it('rejects a body signed with another secret', () => {
    expect(verifySignature(body, sign(body.toString(), 'other'), 'secret')).toBe(false);
  });

  it('rejects a changed body', () => {
    const header = sign(body.toString(), 'secret');
    expect(verifySignature(Buffer.from('{"hello":"there"}'), header, 'secret')).toBe(false);
  });

  it('rejects a missing header, a wrong prefix or a missing secret', () => {
    expect(verifySignature(body, undefined, 'secret')).toBe(false);
    expect(verifySignature(body, 'sha1=abc', 'secret')).toBe(false);
    expect(verifySignature(body, sign(body.toString(), 'secret'), undefined)).toBe(false);
  });

  it('rejects a header of the wrong length without throwing', () => {
    expect(verifySignature(body, 'sha256=short', 'secret')).toBe(false);
  });
});
