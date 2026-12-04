import { formatTags } from './formats';

describe('formatTags', () => {

  it('orders tables, machine-readable formats (API last), documents', () => {
    expect(formatTags(['PDF', 'API', 'XML', 'CSV', 'XLSX', 'JSON']).map(tag => tag.label))
      .toEqual(['CSV', 'XLSX', 'JSON', 'XML', 'API', 'PDF']);
  });

  it('gives each tag its color group', () => {
    expect(formatTags(['CSV', 'API', 'HTML'])).toEqual([
      { label: 'CSV', group: 'table' },
      { label: 'API', group: 'machine' },
      { label: 'HTML', group: 'doc' },
    ]);
  });

  it('labels JSON_LD as JSON-LD', () => {
    expect(formatTags(['JSON_LD'])).toEqual([{ label: 'JSON-LD', group: 'machine' }]);
  });

  it('drops unknown formats', () => {
    expect(formatTags(['unknown', 'CSV', 'OCTET'])).toEqual([{ label: 'CSV', group: 'table' }]);
  });
});
