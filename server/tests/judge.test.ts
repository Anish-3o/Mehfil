import { getClaude } from '../src/ai/claude';
import { judgeUkhana } from '../src/ai/judge';

jest.mock('../src/ai/claude', () => ({
  ...jest.requireActual('../src/ai/claude'),
  getClaude: jest.fn(),
}));

const parse = jest.fn();

beforeEach(() => {
  jest.mocked(getClaude).mockReturnValue({ beta: { messages: { parse } } } as never);
});

describe('judgeUkhana', () => {
  it('sends the ukhana with low effort, a JSON format and refusal fallbacks', async () => {
    parse.mockResolvedValue({
      stop_reason: 'end_turn',
      parsed_output: { is_ukhana: true, score: 8.4, comment: ' छान यमक! ' },
    });

    await expect(judgeUkhana('भाजीत भाजी मेथीची…', 'mr')).resolves.toEqual({
      isUkhana: true,
      score: 8,
      comment: 'छान यमक!',
    });
    const params = parse.mock.calls[0][0];
    expect(params).toMatchObject({
      model: 'claude-opus-5-5',
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: 'भाजीत भाजी मेथीची…' }],
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    expect(params.output_config.format).toBeDefined();
    expect(params.system).toContain('Marathi');
  });

  it('keeps the score between 1 and 10', async () => {
    parse.mockResolvedValue({
      stop_reason: 'end_turn',
      parsed_output: { is_ukhana: true, score: 14, comment: 'वा!' },
    });
    expect((await judgeUkhana('x', 'mr'))?.score).toBe(10);
  });

  it('returns null when declined or empty', async () => {
    parse.mockResolvedValueOnce({ stop_reason: 'refusal', parsed_output: null });
    expect(await judgeUkhana('x', 'hi')).toBeNull();
    parse.mockResolvedValueOnce({ stop_reason: 'end_turn', parsed_output: null });
    expect(await judgeUkhana('x', 'en')).toBeNull();
  });
});
