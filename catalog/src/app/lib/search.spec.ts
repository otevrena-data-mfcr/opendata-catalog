import { fold, searchCondition, searchStems, stemPattern } from './search';

describe('search', () => {

  it('folds case and diacritics', () => {
    expect(fold('Rozpočet DANÍ Žluťoučký')).toBe('rozpocet dani zlutoucky');
  });

  it('splits the query into stems: longer words lose their Czech ending', () => {
    expect(searchStems('Rozpočet daní')).toEqual(['rozpoc', 'dani']);
    // 5 letters lose 1 (at least 4 kept), shorter words stay, 1-letter words are dropped
    expect(searchStems('obcí a kraje')).toEqual(['obci', 'kraj']);
  });

  it('keeps numbers and splits on punctuation', () => {
    expect(searchStems('FIN 2-12 M, 2016')).toEqual(['fin', '12', '2016']);
  });

  it('gives no stems for an empty or one-letter query', () => {
    expect(searchStems('')).toEqual([]);
    expect(searchStems(' a  ')).toEqual([]);
  });

  it('matches letters with and without diacritics', () => {
    const pattern = new RegExp(stemPattern('rozpoc'), 'i');
    expect(pattern.test('Rozpočet')).toBeTrue();
    expect(pattern.test('rozpoctu')).toBeTrue();
    expect(pattern.test('rozpočtu státu')).toBeTrue();
    expect(pattern.test('rozvaha')).toBeFalse();
  });

  it('"příloha" (with or without diacritics) finds "Příloha"', () => {
    for (const query of ['příloha', 'priloha', 'PŘÍLOHY']) {
      const pattern = new RegExp(stemPattern(searchStems(query)[0]), 'i');
      expect(pattern.test('Příloha - období 12/2016')).withContext(query).toBeTrue();
    }
  });

  it('builds a SPARQL condition: every word in one of the variables', () => {
    expect(searchCondition(['dan', 'obci'], ['?title', '?description'])).toBe(
      '(REGEX(COALESCE(?title, ""), "[dď][aáä][nň]", "i") || REGEX(COALESCE(?description, ""), "[dď][aáä][nň]", "i"))' +
      ' && (REGEX(COALESCE(?title, ""), "[oóô]b[cč][ií]", "i") || REGEX(COALESCE(?description, ""), "[oóô]b[cč][ií]", "i"))'
    );
  });
});
