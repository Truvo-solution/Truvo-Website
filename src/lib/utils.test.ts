import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('joins truthy string and number class values', () => {
    expect(cn('a', 'b', 3)).toBe('a b 3');
  });

  it('drops falsy values (false, null, undefined, empty string, 0)', () => {
    expect(cn('a', false, null, undefined, '', 0, 'b')).toBe('a b');
  });

  it('flattens nested arrays recursively', () => {
    expect(cn(['a', ['b', [false, 'c']]], 'd')).toBe('a b c d');
  });

  it('ignores empty nested arrays without adding whitespace', () => {
    expect(cn('a', [], [[]], 'b')).toBe('a b');
  });

  it('returns an empty string when nothing is truthy', () => {
    expect(cn(false, null)).toBe('');
  });

  it('ignores `true` (no implicit "true" class)', () => {
    expect(cn(true, 'a')).toBe('a');
  });
});
