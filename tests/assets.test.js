import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { GAMES_CATALOG, AVATARS } from '../src/utils/constants.js';
import {
  getGameArtSvg,
  getAvatarSvg,
  getHeroDioramaSvg,
  getEmptyStateSvg,
  getTrophyIllustrationSvg
} from '../src/components/game-art.js';

const PUBLIC = path.resolve(process.cwd(), 'public/assets');

describe('Unified 3D Tactile Studio WebP Assets (36 total)', () => {
  it('provides valid, size-budgeted WebP cover art for all 21 games', () => {
    for (const g of GAMES_CATALOG) {
      const file = path.join(PUBLIC, 'games', `${g.id}.webp`);
      expect(fs.existsSync(file), `missing ${file}`).toBe(true);
      const buf = fs.readFileSync(file);
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
      expect(buf.length).toBeLessThanOrEqual(80 * 1024);
      expect(getGameArtSvg(g.id)).toContain(`./assets/games/${g.id}.webp`);
    }
  });

  it('provides valid, size-budgeted WebP portraits for all 12 mascot avatars', () => {
    for (const av of AVATARS) {
      const file = path.join(PUBLIC, 'avatars', `${av.id}.webp`);
      expect(fs.existsSync(file), `missing ${file}`).toBe(true);
      const buf = fs.readFileSync(file);
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
      expect(buf.length).toBeLessThanOrEqual(40 * 1024);
      expect(getAvatarSvg(av.id)).toContain(`./assets/avatars/${av.id}.webp`);
    }
  });

  it('provides hero-diorama, victory, and empty-table WebP studio illustrations', () => {
    for (const name of ['hero-diorama', 'victory', 'empty-table']) {
      const file = path.join(PUBLIC, 'illustrations', `${name}.webp`);
      expect(fs.existsSync(file), `missing ${file}`).toBe(true);
      const buf = fs.readFileSync(file);
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
      expect(buf.length).toBeLessThanOrEqual(80 * 1024);
    }
    expect(getHeroDioramaSvg()).toContain('./assets/illustrations/hero-diorama.webp');
    expect(getTrophyIllustrationSvg()).toContain('./assets/illustrations/victory.webp');
    expect(getEmptyStateSvg()).toContain('./assets/illustrations/empty-table.webp');
  });
});
