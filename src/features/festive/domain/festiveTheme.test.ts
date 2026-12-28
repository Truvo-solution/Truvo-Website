import { describe, expect, it } from 'vitest';
import { festiveDay, resolveFestiveTheme } from './festiveTheme';

const snow = {
  _id: 'snow',
  enabled: true,
  style: 'snow',
  startDate: '2026-12-20',
  endDate: '2027-01-01',
  greeting: ' Happy New Year ',
};
const noon = (day: string) => new Date(`${day}T06:30:00Z`);

describe('resolveFestiveTheme', () => {
  it('shows a theme from its first day to its last day', () => {
    expect(resolveFestiveTheme([snow], noon('2026-12-19'))).toBeNull();
    expect(resolveFestiveTheme([snow], noon('2026-12-20'))?.greeting).toBe('Happy New Year');
    expect(resolveFestiveTheme([snow], noon('2027-01-01'))?.style).toBe('snow');
    expect(resolveFestiveTheme([snow], noon('2027-01-02'))).toBeNull();
  });

  it('changes day at midnight in Sri Lanka', () => {
    expect(festiveDay(new Date('2027-01-01T18:29:00Z'))).toBe('2027-01-01');
    expect(festiveDay(new Date('2027-01-01T18:30:00Z'))).toBe('2027-01-02');
  });

  it('ignores themes that are off, incomplete or unknown', () => {
    const rows = [
      { ...snow, enabled: false },
      { ...snow, endDate: null },
      { ...snow, style: 'confetti' },
    ];
    expect(resolveFestiveTheme(rows, noon('2026-12-25'))).toBeNull();
    expect(resolveFestiveTheme(null, noon('2026-12-25'))).toBeNull();
  });

  it('prefers the theme that started last when two overlap', () => {
    const pongal = { ...snow, _id: 'p', style: 'pongal', startDate: '2026-12-30' };
    expect(resolveFestiveTheme([snow, pongal], noon('2026-12-31'))?.id).toBe('p');
  });

  it('trims custom bannerText and defaults to empty string when omitted', () => {
    const withBanner = { ...snow, bannerText: '  Seasons Greetings from Truvo  ' };
    expect(resolveFestiveTheme([withBanner], noon('2026-12-25'))?.bannerText).toBe(
      'Seasons Greetings from Truvo',
    );
    expect(resolveFestiveTheme([snow], noon('2026-12-25'))?.bannerText).toBe('');
  });

  it('resolves the vesak festive style when active', () => {
    const vesak = {
      _id: 'vesak-2027',
      enabled: true,
      style: 'vesak',
      startDate: '2027-05-18',
      endDate: '2027-05-24',
      greeting: 'Happy Vesak',
    };
    const resolved = resolveFestiveTheme([vesak], noon('2027-05-20'));
    expect(resolved?.style).toBe('vesak');
    expect(resolved?.greeting).toBe('Happy Vesak');
  });
});
