import { SONGS, songTitle } from '../src/culture/songs';
import { UKHANE_EXAMPLES } from '../src/culture/ukhane';
import {
  firstSound,
  lastLetterToShow,
  lastSound,
  looksLikeSong,
  soundKey,
} from '../src/domain/antakshari';
import {
  CLAIMS,
  callOrder,
  claimIsValid,
  makeTicket,
  rowNumbers,
  ticketNumbers,
} from '../src/domain/tambola';
import { LANGUAGES, t, type MessageKey } from '../src/i18n/messages';

describe('antakshari letters', () => {
  it('reads the same sound from Devanagari and English letters', () => {
    expect(soundKey('गले')).toBe('gl');
    expect(soundKey('gale')).toBe('gl');
    expect(soundKey('आजा')).toBe('aj');
    expect(soundKey('है')).toBe('h');
    expect(soundKey('हैं')).toBe('h'); // the nasal dot is ignored
    expect(soundKey('ख़त')).toBe(soundKey('khat'));
  });

  it('finds the first and last sound of a song', () => {
    expect(firstSound('लग जा गले')).toBe('l');
    expect(lastSound('लग जा गले')).toBe('l');
    expect(firstSound('Aaj phir jeene ki tamanna hai')).toBe('a');
    expect(lastSound('Aaj phir jeene ki tamanna hai')).toBe('h');
    expect(firstSound('एक प्यार का नगमा है')).toBe('a');
  });

  it('counts aspirated and plain letters as the same', () => {
    expect(firstSound('खोया खोया चाँद')).toBe(firstSound('कभी कभी'));
    expect(firstSound('शुक्रतारा मंदवारा')).toBe(firstSound('सावन का महीना'));
  });

  it('shows the last letter the way people say it', () => {
    expect(lastLetterToShow('लग जा गले')).toBe('ल');
    expect(lastLetterToShow('हम दोनों दो प्रेमी')).toBe('म');
    expect(lastLetterToShow('अरे संसार संसार')).toBe('र');
    expect(lastLetterToShow('Lag ja gale')).toBe('L');
    expect(lastLetterToShow('Tum jo mil gaye ho')).toBe('H');
  });

  it('wants more than one word for a song', () => {
    expect(looksLikeSong('लग जा गले')).toBe(true);
    expect(looksLikeSong('हो')).toBe(false);
    expect(looksLikeSong('ok!')).toBe(false);
  });
});

describe('song list', () => {
  it.each(LANGUAGES)('every %s song has a start and an end letter', (language) => {
    for (const song of SONGS[language]) {
      const title = songTitle(song, language);
      expect(firstSound(title)).not.toBe('');
      expect(lastLetterToShow(title)).not.toBe('');
    }
  });

  it('has unique ids', () => {
    const ids = [...SONGS.mr, ...SONGS.hi].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has ukhane examples with a place for the name', () => {
    expect(UKHANE_EXAMPLES.length).toBeGreaterThan(0);
    for (const example of UKHANE_EXAMPLES) expect(example).toContain('___');
  });
});

describe('tambola tickets', () => {
  it('follow the rules, every time', () => {
    for (let i = 0; i < 200; i++) {
      const ticket = makeTicket();
      expect(ticket).toHaveLength(27);
      expect(ticketNumbers(ticket)).toHaveLength(15);
      expect(new Set(ticketNumbers(ticket)).size).toBe(15);

      for (let row = 0; row < 3; row++) expect(rowNumbers(ticket, row)).toHaveLength(5);
      for (let col = 0; col < 9; col++) {
        const column = [0, 1, 2].map((row) => ticket[row * 9 + col]).filter((n) => n > 0);
        expect(column.length).toBeGreaterThan(0);
        expect([...column].sort((a, b) => a - b)).toEqual(column); // going down
        const low = col === 0 ? 1 : col * 10;
        const high = col === 0 ? 9 : col === 8 ? 90 : col * 10 + 9;
        for (const n of column) {
          expect(n).toBeGreaterThanOrEqual(low);
          expect(n).toBeLessThanOrEqual(high);
        }
      }
    }
  });

  it('calls every number from 1 to 90 once', () => {
    const calls = callOrder();
    expect([...calls].sort((a, b) => a - b)).toEqual(Array.from({ length: 90 }, (_, i) => i + 1));
  });

  it('checks claims against the numbers called', () => {
    const ticket = makeTicket();
    const top = rowNumbers(ticket, 0);
    const called = new Set(top);

    expect(claimIsValid('top', ticket, called)).toBe(true);
    expect(claimIsValid('jaldi5', ticket, called)).toBe(true);
    expect(claimIsValid('middle', ticket, called)).toBe(false);
    expect(claimIsValid('full', ticket, called)).toBe(false);
    expect(claimIsValid('jaldi5', ticket, new Set(top.slice(0, 4)))).toBe(false);
    expect(claimIsValid('full', ticket, new Set(ticketNumbers(ticket)))).toBe(true);
    expect(CLAIMS).toHaveLength(5);
  });
});

describe('WhatsApp limits', () => {
  const buttons = [
    'btnMore',
    'btnMenu',
    'btnReveal',
    'btnStop',
    'btnNextNumbers',
    'btnClaim',
    'btnTicket',
    'consentYes',
    'consentNo',
    'roleElder',
    'roleFamily',
    'deleteYes',
    'deleteNo',
    'menuButton',
    'tambolaClaimButton',
  ] as const;
  const rows = [
    'menuKodi',
    'menuMhani',
    'menuAntakshari',
    'menuUkhane',
    'menuTambola',
    'menuAdd',
    'menuFamily',
    'menuLanguage',
    'menuHelp',
    'claimJaldi5',
    'claimFull',
    'tambolaRowTop',
    'tambolaRowMiddle',
    'tambolaRowBottom',
  ] as const;
  const descriptions = [
    'menuKodiDesc',
    'menuMhaniDesc',
    'menuAntakshariDesc',
    'menuUkhaneDesc',
    'menuTambolaDesc',
    'menuAddDesc',
    'menuFamilyDesc',
    'claimJaldi5Desc',
    'claimFullDesc',
  ] as const;

  it.each(LANGUAGES)('%s button and list titles fit', (language) => {
    const tooLong = (keys: readonly MessageKey[], max: number) =>
      keys
        .filter((key) => t(language, key).length > max)
        .map((key) => `${key}: ${t(language, key)}`);
    expect(tooLong(buttons, 20)).toEqual([]);
    expect(tooLong(rows, 24)).toEqual([]);
    expect(tooLong(descriptions, 72)).toEqual([]);
  });
});
