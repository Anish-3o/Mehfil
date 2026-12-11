import { getClaude } from '../src/ai/claude';
import { companionReply } from '../src/ai/companion';

jest.mock('../src/ai/claude', () => ({
  ...jest.requireActual('../src/ai/claude'),
  getClaude: jest.fn(),
}));

const parse = jest.fn();
const person = { name: 'Kamla', role: 'elder' as const };

beforeEach(() => {
  jest.mocked(getClaude).mockReturnValue({ beta: { messages: { parse } } } as never);
});

describe('companionReply', () => {
  it('sends the history, low effort, a JSON format and refusal fallbacks', async () => {
    parse.mockResolvedValue({
      stop_reason: 'end_turn',
      parsed_output: { reply: ' नमस्कार आजी! ', mood: 'good', concern: false, note: ' ' },
    });

    const result = await companionReply({
      language: 'mr',
      person,
      history: [
        { role: 'assistant', text: 'old greeting' }, // dropped: must start with the user
        { role: 'user', text: 'काल बाजारात गेले' },
        { role: 'assistant', text: 'छान!' },
      ],
      text: 'नमस्कार',
    });

    expect(result).toEqual({ reply: 'नमस्कार आजी!', mood: 'good', concern: false, note: '' });
    const params = parse.mock.calls[0][0];
    expect(params).toMatchObject({
      model: 'claude-opus-5-5',
      output_config: { effort: 'low' },
      messages: [
        { role: 'user', content: 'काल बाजारात गेले' },
        { role: 'assistant', content: 'छान!' },
        { role: 'user', content: 'नमस्कार' },
      ],
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    expect(params.output_config.format).toBeDefined();
    expect(params.system).toContain('Marathi');
    expect(params.system).toContain('Kamla');
    expect(params.system).toContain('112');
  });

  it('turns an unknown mood into null', async () => {
    parse.mockResolvedValue({
      stop_reason: 'end_turn',
      parsed_output: { reply: 'Hello!', mood: 'unknown', concern: false, note: '' },
    });
    const result = await companionReply({ language: 'en', person, history: [], text: 'hi' });
    expect(result.mood).toBeNull();
  });

  it('answers politely when the request is declined', async () => {
    parse.mockResolvedValue({ stop_reason: 'refusal', parsed_output: null });
    const result = await companionReply({ language: 'hi', person, history: [], text: '…' });
    expect(result.reply).toContain('माफ़ कीजिए');
    expect(result.mood).toBeNull();
  });

  it('falls back to the error message when nothing comes back', async () => {
    parse.mockResolvedValue({ stop_reason: 'end_turn', parsed_output: null });
    const result = await companionReply({ language: 'en', person, history: [], text: 'hi' });
    expect(result.reply).toContain('Sorry');
  });
});
