import { describe, expect, it } from 'vitest';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from '../translations';

describe('i18n Language Switcher Bundles', () => {
  it('supports strictly the 5 configured languages', () => {
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(['en', 'id', 'ja', 'ru', 'ar']);
    expect(Object.keys(TRANSLATIONS).sort()).toEqual(['ar', 'en', 'id', 'ja', 'ru']);
  });

  it('provides complete face labels, color names, and move descriptions for every language', () => {
    const faceIds = ['F', 'R', 'B', 'L', 'U', 'D'] as const;
    const colorIds = ['W', 'R', 'G', 'Y', 'O', 'B'] as const;
    const sampleMoves = ['R', "U'", 'F2', 'Rw', "Dw'", 'M2', 'x'];

    for (const opt of SUPPORTED_LANGUAGES) {
      const bundle = TRANSLATIONS[opt.code];
      for (const f of faceIds) {
        expect(bundle.faceLabels[f].title.length).toBeGreaterThan(0);
        expect(bundle.faceLabels[f].guide.length).toBeGreaterThan(0);
      }
      for (const c of colorIds) {
        expect(bundle.colors[c].length).toBeGreaterThan(0);
      }
      for (const mv of sampleMoves) {
        expect(bundle.describeMove(mv).length).toBeGreaterThan(0);
      }
      expect(bundle.howSteps).toHaveLength(3);
      expect(bundle.ocrTips).toHaveLength(4);
      expect(bundle.rubikTimerBtn.length).toBeGreaterThan(0);
      expect(bundle.rubikTrainingBtn.length).toBeGreaterThan(0);
      expect(bundle.rubikPlaygroundBtn.length).toBeGreaterThan(0);
      expect(bundle.heroScrambleBtn.length).toBeGreaterThan(0);
      expect(bundle.patternCollectionLabel(12).length).toBeGreaterThan(0);
      expect(bundle.finishHistoryTitle(5).length).toBeGreaterThan(0);
      expect(bundle.settingsTitle.length).toBeGreaterThan(0);
      expect(bundle.recentSolvesTitle.length).toBeGreaterThan(0);
      expect(bundle.drawerDonateTitle.length).toBeGreaterThan(0);
      expect(bundle.madeByFooter).toContain('afthdev.ai');
      expect(bundle.appTitle).toBe('Play Rubik');
    }

    expect(SUPPORTED_LANGUAGES.find((l) => l.code === 'ar')?.dir).toBe('rtl');
    expect(SUPPORTED_LANGUAGES.find((l) => l.code === 'en')?.dir).toBe('ltr');
  });
});
