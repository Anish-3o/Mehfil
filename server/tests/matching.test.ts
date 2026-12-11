import {
  firstLetter,
  isGiveUp,
  levenshtein,
  matchesAnswer,
  normalize,
} from '../src/domain/matching';
import { matchCommand } from '../src/bot/commands';
import { parseIndianMobile } from '../src/bot/family';

describe('normalize', () => {
  it('lowercases, drops punctuation and trims', () => {
    expect(normalize('  Hello, WORLD!! ')).toBe('hello world');
    expect(normalize('आकाश।')).toBe('आकाश');
  });
});

describe('levenshtein', () => {
  it('counts edits', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('', 'abc')).toBe(3);
  });
});

describe('matchesAnswer', () => {
  const answers = ['गोगलगाय', 'gogalgay', 'snail'];

  it('accepts the answer inside a sentence', () => {
    expect(matchesAnswer('मला वाटतं गोगलगाय आहे', answers)).toBe(true);
    expect(matchesAnswer('Snail!', answers)).toBe(true);
  });

  it('forgives a small spelling slip', () => {
    expect(matchesAnswer('गोगलगाई', answers)).toBe(true);
    expect(matchesAnswer('gogalgai', answers)).toBe(true);
  });

  it('rejects a wrong answer', () => {
    expect(matchesAnswer('मांजर', answers)).toBe(false);
    expect(matchesAnswer('cat', answers)).toBe(false);
  });
});

describe('isGiveUp and firstLetter', () => {
  it('spots "I don\'t know"', () => {
    expect(isGiveUp('माहित नाही')).toBe(true);
    expect(isGiveUp('पता नहीं')).toBe(true);
    expect(isGiveUp('आकाश')).toBe(false);
  });

  it('gives a whole first letter, with its vowel sign', () => {
    expect(firstLetter('कासव')).toBe('का');
    expect(firstLetter('sky')).toBe('s');
  });
});

describe('matchCommand', () => {
  it('knows commands in three languages and from buttons', () => {
    expect(matchCommand('कोडे')).toEqual({ kind: 'kodi' });
    expect(matchCommand('Paheli')).toEqual({ kind: 'kodi' });
    expect(matchCommand('म्हण')).toEqual({ kind: 'mhani' });
    expect(matchCommand('माहिती पुसा')).toEqual({ kind: 'delete' });
    expect(matchCommand('anything', 'cmd:menu')).toEqual({ kind: 'menu' });
  });

  it('reads JOIN codes', () => {
    expect(matchCommand('join k7m2qx.')).toEqual({ kind: 'join', code: 'K7M2QX' });
    expect(matchCommand('जॉइन K7M2QX')).toEqual({ kind: 'join', code: 'K7M2QX' });
  });

  it('leaves ordinary chat alone', () => {
    expect(matchCommand('आज मी कोडे सोडवले')).toBeNull();
    expect(matchCommand(undefined, 'game:reveal')).toBeNull();
  });
});

describe('parseIndianMobile', () => {
  it('accepts common ways of writing a number', () => {
    expect(parseIndianMobile('98765 43210')).toBe('919876543210');
    expect(parseIndianMobile('+91-98765-43210')).toBe('919876543210');
    expect(parseIndianMobile('09876543210')).toBe('919876543210');
  });

  it('rejects numbers that are not Indian mobiles', () => {
    expect(parseIndianMobile('12345')).toBeNull();
    expect(parseIndianMobile('5876543210')).toBeNull();
  });
});
