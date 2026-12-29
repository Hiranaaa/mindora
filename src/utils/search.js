import { GAMES_CATALOG } from './constants.js';
import { getLanguage, getLocalizedGame } from '../services/i18n.js';

export function scoreSearchMatch(query, candidateText) {
  const q = String(query || '').trim().toLowerCase();
  const text = String(candidateText || '').trim().toLowerCase();
  if (!q) return 1;
  if (!text) return 0;

  if (text === q) return 220;
  if (text.startsWith(q)) return 180;
  const wordBoundaryIdx = text.indexOf(` ${q}`);
  if (wordBoundaryIdx !== -1) return 150 - wordBoundaryIdx * 0.2;
  const substringIdx = text.indexOf(q);
  if (substringIdx !== -1) return 120 - substringIdx * 0.25;

  // Elastic subsequence fuzzy matching (e.g. "chss" -> "Chess", "sudk" -> "Sudoku")
  let qi = 0;
  let score = 0;
  let consecutive = 0;
  let lastMatch = -2;

  for (let ti = 0; ti < text.length && qi < q.length; ti += 1) {
    if (text[ti] === q[qi]) {
      consecutive = ti === lastMatch + 1 ? consecutive + 1 : 0;
      score += 8 + consecutive * 6 + (ti === 0 || text[ti - 1] === ' ' ? 10 : 0);
      lastMatch = ti;
      qi += 1;
    }
  }

  if (qi < q.length) return 0;
  return Math.max(10, Math.round(score - (text.length - q.length) * 0.15));
}

export function highlightQueryMatch(text, query) {
  const safe = String(text || '');
  const q = String(query || '').trim();
  if (!q) return [{ text: safe, match: false }];

  const idx = safe.toLowerCase().indexOf(q.toLowerCase());
  if (idx !== -1) {
    return [
      { text: safe.slice(0, idx), match: false },
      { text: safe.slice(idx, idx + q.length), match: true },
      { text: safe.slice(idx + q.length), match: false }
    ].filter((part) => part.text.length > 0);
  }
  return [{ text: safe, match: false }];
}

export function searchCatalogAndActions(query) {
  const isId = getLanguage() === 'id';
  const q = String(query || '').trim();

  const games = GAMES_CATALOG
    .map((raw) => {
      const game = getLocalizedGame(raw);
      if (!q) return { game, score: game.popular ? 120 : 80 };
      const titleScore = scoreSearchMatch(q, game.title) * 2;
      const tagScore = scoreSearchMatch(q, `${game.category} ${game.difficulty} ${game.modeBadge}`);
      const descMatch = game.description.toLowerCase().includes(q) ? 95 : 0;
      const best = Math.max(titleScore, tagScore, descMatch);
      return { game, score: best };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.game);

  const quickActions = [
    { id: 'act-home', type: 'route', route: '/', title: isId ? 'Beranda' : 'Home', subtitle: isId ? 'Halaman utama & pemanasan harian' : 'Dashboard & daily warmup', icon: 'home', keywords: 'home beranda dashboard' },
    { id: 'act-games', type: 'route', route: '/games', title: isId ? 'Perpustakaan 21 Game' : 'All 21 Games Library', subtitle: isId ? 'Jelajah & filter seluruh katalog' : 'Browse & filter full catalog', icon: 'gamepad', keywords: 'games library katalog semua' },
    { id: 'act-brain', type: 'route', route: '/brain-training', title: isId ? 'Pusat Asah Otak' : 'Brain Training Hub', subtitle: isId ? 'Latihan fokus, memori & logika' : 'Focus, memory & logic drills', icon: 'brain', keywords: 'brain training otak' },
    { id: 'act-arena', type: 'route', route: '/multiplayer', title: isId ? 'Arena Tabletop & 2P' : 'Tabletop & 2P Arena', subtitle: isId ? 'Meja AI instan & pass-and-play' : 'Instant AI rooms & local 2P', icon: 'users', keywords: 'arena multiplayer lobby room meja' },
    { id: 'act-leaderboard', type: 'route', route: '/leaderboard', title: isId ? 'Papan Peringkat' : 'Leaderboard', subtitle: isId ? 'Peringkat XP Global, Mingguan & Harian' : 'Global, Weekly & Daily XP ranks', icon: 'trophy', keywords: 'leaderboard rank peringkat xp' },
    { id: 'act-profile', type: 'route', route: '/profile', title: isId ? 'Kartu Main & Profil' : 'Play Pass & Profile', subtitle: isId ? 'Ganti nama, avatar & lihat riwayat' : 'Edit name, mascot & match log', icon: 'user', keywords: 'profile profil avatar' },
    { id: 'act-theme', type: 'command', command: 'toggle-theme', title: isId ? 'Ganti Tema (Terang / Gelap)' : 'Toggle Theme (Light / Dark)', subtitle: 'Playground Pop ↔ Midnight Console', icon: 'moon', keywords: 'theme dark light tema gelap terang' },
    { id: 'act-lang', type: 'command', command: 'toggle-lang', title: isId ? 'Ganti Bahasa (ID / EN)' : 'Switch Language (EN / ID)', subtitle: isId ? 'Beralih ke English' : 'Beralih ke Bahasa Indonesia', icon: 'settings', keywords: 'language bahasa english indonesia' },
    { id: 'act-sound', type: 'command', command: 'toggle-sound', title: isId ? 'Aktif / Matikan Efek Suara' : 'Toggle Sound Effects', subtitle: isId ? 'Atur audio klik & keyboard' : 'Audio clicks & keyboard SFX', icon: 'volumeOn', keywords: 'sound audio suara mute' },
    { id: 'act-surprise', type: 'command', command: 'surprise', title: isId ? 'Pilih Game Acak' : 'Surprise Me (Random Game)', subtitle: isId ? 'Langsung buka salah satu dari 21 game' : 'Launch a random game from 21 titles', icon: 'shuffle', keywords: 'random surprise acak' },
    { id: 'act-install', type: 'command', command: 'install-pwa', title: isId ? 'Pasang Aplikasi MINDORA (PWA)' : 'Install MINDORA App (PWA)', subtitle: isId ? 'Simpan ke layar utama untuk akses cepat' : 'Save to home screen & offline ready', icon: 'plus', keywords: 'install pwa app aplikasi' }
  ]
    .map((act) => ({
      ...act,
      score: q
        ? Math.max(
            scoreSearchMatch(q, act.title) * 1.6,
            act.keywords.split(' ').reduce((m, kw) => Math.max(m, scoreSearchMatch(q, kw)), 0),
            act.subtitle.toLowerCase().includes(q) ? 85 : 0
          )
        : 60
    }))
    .filter((act) => act.score > 0)
    .sort((a, b) => b.score - a.score);

  return { games, actions: quickActions };
}
