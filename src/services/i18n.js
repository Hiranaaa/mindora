import { getSettings, saveSettings } from './storage.js';

const DICT = {
  en: {
    'nav.home': 'Home',
    'nav.games': 'Games',
    'nav.brain': 'Brain Training',
    'nav.brainShort': 'Brain',
    'nav.arena': 'Arena',
    'nav.leaderboard': 'Leaderboard',
    'nav.profile': 'Profile',
    'nav.settings': 'Settings',
    'nav.searchPlaceholder': 'Search 21 games...',
    'nav.about': 'About',
    'nav.help': 'Help Center',
    'nav.privacy': 'Privacy',
    'nav.terms': 'Terms',

    'lang.label': 'Language',
    'lang.en': 'English',
    'lang.id': 'Bahasa Indonesia',
    'lang.switchedToId': 'Bahasa Indonesia aktif',
    'lang.switchedToEn': 'English language active',

    'home.badge': 'PLAY INSTANTLY · 21 GAMES',
    'home.heroTitle': 'Pick a game.<br>Play in one tap.',
    'home.heroDesc': 'Chess, UNO 2v2, Sudoku, Ludo, and rapid brain drills — zero sign-up, zero ads, progressive levels 1–10.',
    'home.quickChess': 'Quick Play Chess',
    'home.surpriseMe': 'Surprise Me',
    'home.warmupTitle': 'Today’s 30-Sec Warmup',
    'home.warmupSolved': 'Solved',
    'home.warmupPrompt': 'Find the missing digit (1–9)',
    'home.warmupFullDaily': 'Full Daily →',
    'home.warmupTryAgain': 'Not quite — try another digit (1–9).',
    'home.warmupSuccess': 'Spot on! Daily warmup solved (+120 XP).',
    'home.featured': 'Featured Games',
    'home.featuredSub': 'Tap any tile to jump straight into play.',
    'home.allGamesLink': 'All 21 Games →',
    'home.brainPicks': 'Quick Brain Drills',
    'home.brainPicksSub': 'Two-minute sprints with progressive levels.',
    'home.multiPicks': 'Classics & Local 2P',
    'home.multiPicksSub': 'Play against smart AI or pass-and-play.',
    'home.jumpBack': 'Jump Back In',
    'home.jumpBackSub': 'Pick up right where you left off.',
    'home.playPass': 'YOUR PLAY PASS',
    'home.manageProfile': 'Edit Profile',
    'home.catAll': 'All 21',
    'home.catBoard': 'Board Classics',
    'home.catCard': 'Card Tables',
    'home.catLogic': 'Logic Puzzles',
    'home.catBrain': 'Brain Drills',
    'home.catMulti': '2P & Arena',

    'games.title': 'Games Library',
    'games.subtitle': 'All 21 handcrafted games — every title supports Level 1–10 progression.',
    'games.searchPlaceholder': 'Search by name, rule, or genre...',
    'games.allDifficulties': 'All Difficulties',
    'games.allModes': 'All Modes',
    'games.resetFilters': 'Reset Filters',
    'games.noMatches': 'No games match that filter',
    'games.titles': '{count} Titles',

    'play.back': 'Back',
    'play.rules': 'Rules',
    'play.howToPlay': 'How to Play',
    'play.leaveTitle': 'Leave {title}?',
    'play.leaveMessage': 'Return to the hub? Unfinished match progress in this arena will be discarded.',
    'play.leaveConfirm': 'Leave Game',
    'play.playNow': 'Play Now',
    'play.close': 'Close',
    'play.playAgain': 'Play Again',
    'play.tryAgain': 'Try Again',
    'play.newRound': 'New Round',
    'play.newMatch': 'New Match',
    'play.restart': 'Restart',
    'play.backToGames': 'Back to Games',
    'play.vsAi': 'vs AI',
    'play.local2p': 'Local 2P',
    'play.yourTurn': 'Your Turn',
    'play.aiTurn': 'AI Thinking...',
    'play.waiting': 'Waiting',
    'play.victory': 'VICTORY',
    'play.defeat': 'DEFEAT',
    'play.draw': 'DRAW',
    'play.matchFinished': 'MATCH FINISHED',

    'level.label': 'Level',
    'level.short': 'Lv. {level}',
    'level.tier.easy': 'Easy',
    'level.tier.medium': 'Medium',
    'level.tier.hard': 'Hard',
    'level.tier.master': 'Master',
    'level.nextCta': 'Next Level (Lv. {level})',
    'level.unlockedToast': 'Level {level} Unlocked!',
    'level.maxReached': 'Max Level Mastered!',
    'level.easyShortcut': 'Easy Lv.1',
    'level.selectAria': 'Select game level',
    'level.stageProgress': 'Stage {current} / 10 · Unlocked Lv.{unlocked}',
    'level.lockedSuffix': '(Locked)',

    'sudoku.mistakes': 'Mistakes: {count}/{max}',
    'sudoku.pause': 'Pause',
    'sudoku.resume': 'Resume',
    'sudoku.tools': 'Tools',
    'sudoku.numPad': 'Number Pad',
    'sudoku.undo': 'Undo',
    'sudoku.redo': 'Redo',
    'sudoku.erase': 'Erase',
    'sudoku.notesOn': 'Notes ON',
    'sudoku.notesOff': 'Notes OFF',
    'sudoku.hint': 'Hint ({count})',
    'sudoku.left': '{count} left',
    'sudoku.newPuzzle': 'New Level {level} Puzzle',
    'sudoku.pausedTitle': 'Grid Hidden While Paused',
    'sudoku.pausedDesc': 'Take a breather — your timer stays frozen until you resume.',
    'sudoku.resumeBtn': 'Resume Game',
    'sudoku.feedbackReady': 'Select an empty cell and tap a digit (1–9).',
    'sudoku.feedbackCorrect': 'Correct! Digit {digit} fits cleanly.',
    'sudoku.feedbackWrong': 'Wrong digit ({digit})! Mistakes: {count}/{max}.',
    'sudoku.feedbackNote': 'Pencil note {digit} updated.',
    'sudoku.feedbackHint': 'Hint placed cleanly!',
    'sudoku.unitRow': 'Row complete! Nice deduction.',
    'sudoku.unitCol': 'Column complete! Great eye.',
    'sudoku.unitBox': '3×3 Box complete!',
    'sudoku.unitMulti': 'Combo! {count} groups completed!',
    'sudoku.solvedTitle': 'Sudoku Level {level} Solved!',
    'sudoku.failedTitle': 'Out of Mistakes',

    'uno.classic': '1v3 Classic UNO',
    'uno.clockwise': 'Clockwise',
    'uno.counterClockwise': 'Counter-CW',
    'uno.drawPile': 'Draw · {count}',
    'uno.callUno': 'UNO!',
    'uno.unoCalled': 'UNO Called!',
    'uno.pickColor': 'Choose Active Color',
    'uno.yourTurnMatch': 'Your turn! Match {color} or {value}.',
    'uno.drewCard': 'You drew 1 card.',
    'uno.red': 'Red',
    'uno.blue': 'Blue',
    'uno.yellow': 'Yellow',
    'uno.green': 'Green',

    'settings.kicker': 'PREFERENCES & DISPLAY',
    'settings.title': 'Settings',
    'settings.subtitle': 'Switch theme, language (English / Indonesia), audio, motion, board contrast, and local storage for {name}.',
    'settings.langTitle': 'Language / Bahasa',
    'settings.langDesc': 'Switch all quizzes, word games, drills, and interface labels between English and Bahasa Indonesia.',
    'settings.themeTitle': 'Midnight Console (Dark Mode)',
    'settings.themeDesc': 'Switch to the dark obsidian-slate console theme with warm gold & emerald highlights.',
    'settings.soundTitle': 'Tactile Audio Feedback',
    'settings.soundDesc': 'Enable subtle Web Audio clicks and completion cues during gameplay.',
    'settings.motionTitle': 'Reduced Motion',
    'settings.motionDesc': 'Minimize transition movement across cards, buttons, and overlays.',
    'settings.contrastTitle': 'High-Contrast Board Borders',
    'settings.contrastDesc': 'Strengthen border and ink contrast on Chess, Sudoku, and Ludo grids.',
    'settings.exitTitle': 'Confirm Leaving Active Games',
    'settings.exitDesc': 'Prompt before exiting an active match from the gameplay top bar.',
    'settings.resetTitle': 'Reset Local Progress',
    'settings.resetDesc': 'Clears local XP, stats, game levels, history, achievements, and generates a fresh Guest ID.',
    'settings.resetBtn': 'Reset Data'
  },

  id: {
    'nav.home': 'Beranda',
    'nav.games': 'Daftar Game',
    'nav.brain': 'Asah Otak',
    'nav.brainShort': 'Otak',
    'nav.arena': 'Arena',
    'nav.leaderboard': 'Peringkat',
    'nav.profile': 'Profil',
    'nav.settings': 'Pengaturan',
    'nav.searchPlaceholder': 'Cari 21 game...',
    'nav.about': 'Tentang',
    'nav.help': 'Bantuan',
    'nav.privacy': 'Privasi',
    'nav.terms': 'Ketentuan',

    'lang.label': 'Bahasa',
    'lang.en': 'English',
    'lang.id': 'Bahasa Indonesia',
    'lang.switchedToId': 'Bahasa Indonesia aktif',
    'lang.switchedToEn': 'English language active',

    'home.badge': 'MAIN INSTAN · 21 GAME',
    'home.heroTitle': 'Pilih game.<br>Main sekali tap.',
    'home.heroDesc': 'Catur, UNO 2v2, Sudoku, Ludo, kuis & asah otak — tanpa login, tanpa iklan, lengkap dengan Level 1–10.',
    'home.quickChess': 'Main Catur Cepat',
    'home.surpriseMe': 'Pilih Acak',
    'home.warmupTitle': 'Pemanasan 30 Detik Hari Ini',
    'home.warmupSolved': 'Selesai',
    'home.warmupPrompt': 'Temukan angka yang hilang (1–9)',
    'home.warmupFullDaily': 'Tantangan Harian →',
    'home.warmupTryAgain': 'Belum tepat — coba angka lain (1–9).',
    'home.warmupSuccess': 'Tepat sekali! Pemanasan harian selesai (+120 XP).',
    'home.featured': 'Game Pilihan',
    'home.featuredSub': 'Tap kartu mana saja untuk langsung bermain.',
    'home.allGamesLink': 'Semua 21 Game →',
    'home.brainPicks': 'Latihan Otak Cepat',
    'home.brainPicksSub': 'Sprint 2 menit dengan tingkat level bertahap.',
    'home.multiPicks': 'Klasik & 2 Pemain Lokal',
    'home.multiPicksSub': 'Main lawan AI cerdas atau bergantian di 1 perangkat.',
    'home.jumpBack': 'Lanjutkan Bermain',
    'home.jumpBackSub': 'Lanjutkan game yang terakhir kamu mainkan.',
    'home.playPass': 'KARTU MAINMU',
    'home.manageProfile': 'Atur Profil',
    'home.catAll': 'Semua 21',
    'home.catBoard': 'Papan Klasik',
    'home.catCard': 'Meja Kartu',
    'home.catLogic': 'Teka-teki Logika',
    'home.catBrain': 'Asah Otak',
    'home.catMulti': '2P & Arena',

    'games.title': 'Perpustakaan Game',
    'games.subtitle': 'Semua 21 game pilihan — tiap game punya progres Level 1–10 dari Mudah sampai Master.',
    'games.searchPlaceholder': 'Cari nama game, aturan, atau kategori...',
    'games.allDifficulties': 'Semua Tingkat',
    'games.allModes': 'Semua Mode',
    'games.resetFilters': 'Reset Filter',
    'games.noMatches': 'Tidak ada game yang cocok dengan filter',
    'games.titles': '{count} Game',

    'play.back': 'Kembali',
    'play.rules': 'Aturan',
    'play.howToPlay': 'Cara Bermain',
    'play.leaveTitle': 'Keluar dari {title}?',
    'play.leaveMessage': 'Kembali ke menu? Progres pertandingan yang belum selesai akan dibatalkan.',
    'play.leaveConfirm': 'Keluar Game',
    'play.playNow': 'Main Sekarang',
    'play.close': 'Tutup',
    'play.playAgain': 'Main Lagi',
    'play.tryAgain': 'Coba Lagi',
    'play.newRound': 'Ronde Baru',
    'play.newMatch': 'Tanding Baru',
    'play.restart': 'Ulangi',
    'play.backToGames': 'Daftar Game',
    'play.vsAi': 'Lawan AI',
    'play.local2p': '2P Lokal',
    'play.yourTurn': 'Giliranmu',
    'play.aiTurn': 'AI Berpikir...',
    'play.waiting': 'Menunggu',
    'play.victory': 'MENANG',
    'play.defeat': 'KALAH',
    'play.draw': 'SERI',
    'play.matchFinished': 'PERTANDINGAN SELESAI',

    'level.label': 'Level',
    'level.short': 'Lv. {level}',
    'level.tier.easy': 'Mudah',
    'level.tier.medium': 'Menengah',
    'level.tier.hard': 'Sulit',
    'level.tier.master': 'Master',
    'level.nextCta': 'Lanjut Level {level}',
    'level.unlockedToast': 'Level {level} Terbuka!',
    'level.maxReached': 'Level Master Tuntas!',
    'level.easyShortcut': 'Mudah Lv.1',
    'level.selectAria': 'Pilih level permainan',
    'level.stageProgress': 'Tahap {current} / 10 · Terbuka Lv.{unlocked}',
    'level.lockedSuffix': '(Terkunci)',

    'sudoku.mistakes': 'Salah: {count}/{max}',
    'sudoku.pause': 'Jeda',
    'sudoku.resume': 'Lanjut',
    'sudoku.tools': 'Alat Bantu',
    'sudoku.numPad': 'Papan Angka',
    'sudoku.undo': 'Urung',
    'sudoku.redo': 'Ulang',
    'sudoku.erase': 'Hapus',
    'sudoku.notesOn': 'Catatan ON',
    'sudoku.notesOff': 'Catatan OFF',
    'sudoku.hint': 'Bantuan ({count})',
    'sudoku.left': 'sisa {count}',
    'sudoku.newPuzzle': 'Puzzle Baru Level {level}',
    'sudoku.pausedTitle': 'Papan Disembunyikan Saat Jeda',
    'sudoku.pausedDesc': 'Istirahat sebentar — timer berhenti sampai kamu menekan Lanjut.',
    'sudoku.resumeBtn': 'Lanjutkan Game',
    'sudoku.feedbackReady': 'Pilih kotak kosong lalu ketuk angka (1–9).',
    'sudoku.feedbackCorrect': 'Benar! Angka {digit} tepat di kotak ini.',
    'sudoku.feedbackWrong': 'Angka salah ({digit})! Kesalahan: {count}/{max}.',
    'sudoku.feedbackNote': 'Catatan pensil {digit} diperbarui.',
    'sudoku.feedbackHint': 'Bantuan terpasang dengan tepat!',
    'sudoku.unitRow': 'Baris selesai! Deduksi mantap.',
    'sudoku.unitCol': 'Kolom selesai! Sangat jeli.',
    'sudoku.unitBox': 'Kotak 3×3 selesai!',
    'sudoku.unitMulti': 'Kombo! {count} grup selesai sekaligus!',
    'sudoku.solvedTitle': 'Sudoku Level {level} Selesai!',
    'sudoku.failedTitle': 'Batas Kesalahan Habis',

    'uno.classic': 'UNO Klasik 1v3',
    'uno.clockwise': 'Searah Jarum Jam',
    'uno.counterClockwise': 'Berlawanan Arah',
    'uno.drawPile': 'Ambil · {count}',
    'uno.callUno': 'UNO!',
    'uno.unoCalled': 'UNO Aktif!',
    'uno.pickColor': 'Pilih Warna Aktif',
    'uno.yourTurnMatch': 'Giliranmu! Cocokkan warna {color} atau simbol {value}.',
    'uno.drewCard': 'Kamu mengambil 1 kartu.',
    'uno.red': 'Merah',
    'uno.blue': 'Biru',
    'uno.yellow': 'Kuning',
    'uno.green': 'Hijau',

    'settings.kicker': 'PREFERENSI & TAMPILAN',
    'settings.title': 'Pengaturan',
    'settings.subtitle': 'Atur tema, bahasa (Indonesia / English), suara, animasi, kontras papan, dan data lokal untuk {name}.',
    'settings.langTitle': 'Bahasa / Language',
    'settings.langDesc': 'Ganti bahasa semua kuis, tebak kata, latihan otak, dan antarmuka antara Bahasa Indonesia & English.',
    'settings.themeTitle': 'Midnight Console (Mode Gelap)',
    'settings.themeDesc': 'Beralih ke tema gelap obsidian-slate dengan aksen emas hangat dan zamrud.',
    'settings.soundTitle': 'Efek Suara Taktil',
    'settings.soundDesc': 'Aktifkan bunyi klik halus dan sinyal menang saat bermain.',
    'settings.motionTitle': 'Kurangi Animasi',
    'settings.motionDesc': 'Minimalkan gerakan transisi pada kartu, tombol, dan papan.',
    'settings.contrastTitle': 'Garis Papan Kontras Tinggi',
    'settings.contrastDesc': 'Pertegas garis tepi pada papan Catur, Sudoku, dan Ludo.',
    'settings.exitTitle': 'Konfirmasi Saat Keluar Game',
    'settings.exitDesc': 'Tampilkan peringatan sebelum keluar dari pertandingan yang sedang berjalan.',
    'settings.resetTitle': 'Reset Data Lokal',
    'settings.resetDesc': 'Menghapus XP, statistik, level game, riwayat, pencapaian, dan membuat ID Tamu baru.',
    'settings.resetBtn': 'Reset Data'
  }
};

const ID_GAME_COPY = {
  chess: {
    description: 'Duel catur penuh 8×8 lengkap dengan rokade, promosi pion, jam tanding, dan AI Level 1–10.',
    rules: [
      'Pilih bidak untuk melihat kotak langkah legal dan tanda tangkap lawan.',
      'Lindungi Raja dan skakmat lawan. Pion di baris ujung otomatis bisa dipromosikan.',
      'Menang membuka level AI yang makin tajam, atau kamu bisa pilih Level 1 (Mudah) kapan saja.'
    ]
  },
  ludo: {
    description: 'Balapkan keempat pion mengelilingi papan Ludo menuju rumah tengah sambil menghindari tangkapan lawan.',
    rules: [
      'Lempar dadu (atau tekan Spasi). Angka 6 mengeluarkan pion dari kandang dan memberi lemparan bonus.',
      'Mendarat di pion lawan mengembalikannya ke kandang; petak bintang (★) selalu aman.',
      'Naik level membuat 3 lawan AI makin agresif mengejar tangkapan dan garis finis.'
    ]
  },
  checkers: {
    description: 'Permainan dam klasik 8×8 dengan lompatan beruntun dan promosi Raja bermahkota.',
    rules: [
      'Gerakkan bidak secara diagonal ke petak gelap yang kosong.',
      'Lompati bidak lawan untuk menangkapnya; lompatan beruntun aktif otomatis.',
      'Capai baris belakang lawan untuk berubah menjadi Raja yang bisa melangkah maju-mundur.'
    ]
  },
  'connect-four': {
    description: 'Jatuhkan keping warna ke rak vertikal 7×6 dan susun 4 sejajar sebelum lawan mendahuluimu.',
    rules: [
      'Pilih kolom untuk menjatuhkan keping ke slot paling bawah yang tersedia.',
      'Susun 4 keping sejajar secara horizontal, vertikal, atau diagonal untuk menang.',
      'Bisa dimainkan melawan AI Level 1–10 maupun 2 Pemain Lokal bergantian.'
    ]
  },
  'tic-tac-toe': {
    description: 'Adu strategi cepat 3×3 mulai dari AI santai di Level 1 hingga tak terkalahkan di Level Master.',
    rules: [
      'Susun tiga simbol X atau O dalam satu baris, kolom, atau diagonal.',
      'Level 1–3 cocok untuk pemanasan santai; Level 8–10 menggunakan minimax sempurna.'
    ]
  },
  uno: {
    description: 'Meja kartu UNO klasik 1 lawan 3 dengan kartu aksi Skip, Reverse, +2, Wild, dan +4.',
    rules: [
      'Mainkan kartu yang warnanya atau angka/simbolnya sama dengan kartu teratas, atau pakai Wild.',
      'Tekan tombol UNO! saat kartu di tangan tersisa 2 atau kurang.',
      'Habiskan semua kartu di tangan duluan untuk menang dan membuka level berikutnya.'
    ]
  },
  'uno-2v2': {
    description: 'Mode tim 2 lawan 2 bersama rekan AI — gabungkan kartu aksi untuk mengunci kemenangan tim!',
    rules: [
      'Kamu dan pemain atas adalah Tim A melawan pemain kiri & kanan (Tim B).',
      'Jika salah satu anggota tim menghabiskan kartunya duluan, tim tersebut memenangkan ronde.'
    ]
  },
  sudoku: {
    description: 'Papan Sudoku 9×9 unik lengkap dengan catatan pensil, Undo/Redo, bantuan Hint, dan reaksi benar/salah instan.',
    rules: [
      'Isi setiap baris, kolom, dan kotak 3×3 dengan angka 1 sampai 9 tanpa pengulangan.',
      'Kotak akan langsung bereaksi hijau jika benar, merah bergetar jika salah, dan merayakan tiap baris/kolom/kotak yang selesai.',
      'Level 1–10 mengatur jumlah petunjuk awal dari santai (42 petunjuk) hingga Master (22 petunjuk).'
    ]
  },
  'number-sequence': {
    description: 'Temukan pola tersembunyi di setiap deret angka sebelum batas kesalahan habis.',
    rules: [
      'Analisis selisih, rasio, pangkat, atau pola berulang pada deret angka.',
      'Pilih jawaban yang tepat (atau tekan tombol 1–4). Maksimal 3 kali salah per sesi.'
    ]
  },
  'word-scramble': {
    description: 'Susun ulang huruf acak menjadi kata bermakna — tersedia bank kata Bahasa Indonesia & Inggris.',
    rules: [
      'Perhatikan huruf acak dan petunjuk singkat di bawahnya.',
      'Ketik jawaban lalu tekan Kirim. Level lebih tinggi menghadirkan kata yang lebih panjang.'
    ]
  },
  'shape-rotation': {
    description: 'Uji penalaran spasial dengan memutar dan mencerminkan bentuk geometri di pikiranmu.',
    rules: [
      'Bayangkan rotasi 90°/180°/270° atau pencerminan pada bentuk yang ditampilkan.',
      'Pilih orientasi akhir yang tepat dari 4 pilihan jawaban.'
    ]
  },
  'spot-difference': {
    description: 'Bandingkan dua grid pola berdampingan dan ketuk satu ubin yang berbeda.',
    rules: [
      'Temukan satu ubin di panel kanan yang berbeda bentuk atau warna dari panel kiri.',
      'Naik level memperbesar grid dan membuat perbedaan semakin menantang.'
    ]
  },
  'math-challenge': {
    description: 'Sprint berhitung cepat 60 detik — dari penjumlahan dasar di Level 1 hingga operasi campuran di Level 10.',
    rules: [
      'Jawab soal aritmetika sebanyak mungkin dalam 60 detik (bisa pakai tombol angka 1–4).',
      'Jawaban beruntun membangun kombo streak dan bonus XP.'
    ]
  },
  'iq-logic': {
    description: 'Rangkaian soal silogisme, logika deduktif, dan penalaran analitis dalam Bahasa Indonesia & Inggris.',
    rules: [
      'Baca premis dengan teliti lalu pilih kesimpulan paling logis.',
      'Selesaikan seluruh soal sebelum jatah 3 kesalahan habis untuk naik level.'
    ]
  },
  'memory-match': {
    description: 'Buka dan cocokkan pasangan kartu 3D dalam jumlah langkah sesedikit mungkin.',
    rules: [
      'Ketuk dua kartu untuk membaliknya dan temukan pasangan ikon yang sama.',
      'Level lebih tinggi menambah jumlah pasangan kartu di papan.'
    ]
  },
  'visual-search': {
    description: 'Pindai grid dengan cepat dan temukan simbol target di antara pengecoh.',
    rules: [
      'Lihat simbol target di bagian atas, lalu ketuk posisi simbol yang sama di papan.',
      'Level lebih tinggi memperluas papan dan menambah kemiripan pengecoh.'
    ]
  },
  'attention-challenge': {
    description: 'Latihan fokus Stroop: pilih warna TINTA teksnya, bukan kata yang tertulis!',
    rules: [
      'Abaikan arti kata warna dan fokus penuh pada warna tinta yang tampil.',
      'Tersedia penuh dalam Bahasa Indonesia (HIJAU/KUNING/BIRU/MERAH) dan Inggris.'
    ]
  },
  'reaction-test': {
    description: 'Uji kecepatan refleks dalam milidetik di 5 ronde — kalahkan target ms tiap level!',
    rules: [
      'Tunggu sampai papan berubah menjadi hijau terang, lalu ketuk secepat mungkin.',
      'Mengetuk terlalu cepat saat masih merah akan mengulang ronde tersebut.'
    ]
  },
  'quiz-battle': {
    description: 'Pertarungan kuis trivia 4 pemain melawan AI dengan timer hitung mundur — tersedia penuh dalam ID & EN!',
    rules: [
      'Jawab soal pengetahuan umum lebih cepat dari 3 rival AI untuk mendapat poin kecepatan lebih besar.',
      'Ganti bahasa EN / ID kapan saja di bar atas untuk berpindah soal Inggris atau Indonesia.'
    ]
  },
  'memory-battle': {
    description: 'Duel adu daya ingat 1v1 — temukan pasangan kartu berturut-turut untuk giliran bonus.',
    rules: [
      'Setiap kali menemukan pasangan yang cocok, kamu mendapat poin dan giliran tambahan.',
      'AI di level tinggi mengingat kartu yang pernah terbuka dengan akurasi tajam!'
    ]
  },
  'typing-race': {
    description: 'Balapan mengetik cepat melawan 2 rival AI dengan teks Bahasa Indonesia maupun Inggris.',
    rules: [
      'Ketik teks yang ditampilkan seakurat dan secepat mungkin untuk memacu mobil progresmu.',
      'Level lebih tinggi meningkatkan kecepatan WPM para rival AI.'
    ]
  }
};

export function getLanguage() {
  return getSettings().language === 'id' ? 'id' : 'en';
}

export function setLanguage(lang) {
  const normalized = lang === 'id' ? 'id' : 'en';
  saveSettings({ language: normalized });
  return normalized;
}

export function toggleLanguage() {
  const next = getLanguage() === 'id' ? 'en' : 'id';
  return setLanguage(next);
}

export function t(key, params = null) {
  const lang = getLanguage();
  let raw = DICT[lang]?.[key] ?? DICT.en[key] ?? key;
  if (params && typeof params === 'object') {
    Object.entries(params).forEach(([k, v]) => {
      raw = raw.replaceAll(`{${k}}`, String(v));
    });
  }
  return raw;
}

export function getLocalizedGame(game) {
  if (!game) return game;
  if (getLanguage() !== 'id') return game;
  const override = ID_GAME_COPY[game.id];
  if (!override) return game;
  return {
    ...game,
    description: override.description || game.description,
    rules: override.rules || game.rules
  };
}
