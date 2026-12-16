import { parseViewStatus } from './view-status';

describe('parseViewStatus', () => {
  it('keeps loading, empty and error states', () => {
    expect(parseViewStatus('loading')).toBe('loading');
    expect(parseViewStatus('empty')).toBe('empty');
    expect(parseViewStatus('error')).toBe('error');
  });

  it('treats any other value as ready content', () => {
    expect(parseViewStatus(null)).toBe('ready');
    expect(parseViewStatus('ready')).toBe('ready');
  });
});
