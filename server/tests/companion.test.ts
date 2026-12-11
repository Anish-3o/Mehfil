import { getClaude } from '../src/ai/claude';
import { companionReply } from '../src/ai/companion';

jest.mock('../src/ai/claude', () => ({
  ...jest.requireActual('../src/ai/claude'),
  getClaude: jest.fn(),
}));

const create = jest.fn();

beforeEach(() => {
  jest.mocked(getClaude).mockReturnValue({ beta: { messages: { create } } } as never);
});

describe('companionReply', () => {
  it('asks Claude with the Marathi prompt, low effort and refusal fallbacks', async () => {
    create.mockResolvedValue({
      stop_reason: 'end_turn',
      content: [
        { type: 'thinking', thinking: '' },
        { type: 'text', text: 'नमस्कार आजी! ' },
        { type: 'text', text: 'आज काय केलं?' },
      ],
    });

    await expect(companionReply('नमस्कार', 'mr')).resolves.toBe('नमस्कार आजी! आज काय केलं?');

    const params = create.mock.calls[0][0];
    expect(params).toMatchObject({
      model: 'claude-opus-5-5',
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: 'नमस्कार' }],
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    expect(params.system).toContain('Marathi');
    expect(params.system).toContain('112');
  });

  it('answers politely when the request is declined', async () => {
    create.mockResolvedValue({ stop_reason: 'refusal', content: [] });
    await expect(companionReply('…', 'hi')).resolves.toContain('माफ़ कीजिए');
  });

  it('falls back to the error message when Claude returns no text', async () => {
    create.mockResolvedValue({ stop_reason: 'end_turn', content: [] });
    await expect(companionReply('hello', 'en')).resolves.toContain('Sorry');
  });
});
