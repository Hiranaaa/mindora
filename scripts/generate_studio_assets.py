#!/usr/bin/env python3
"""
MINDORA v2 — 100% Unified 3D Tactile Studio Asset Generator
Renders all 21 bespoke game covers (640x360), 12 collectible 3D mascot avatars (256x256),
and 3 studio illustrations (hero-diorama, victory, empty-table) at 2x HiDPI via headless
Chromium + Pillow Lanczos WebP downsampling.

Zero hybrid styles, zero outline clash, zero text truncation.
"""

import io
import os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_ASSETS = ROOT / "public" / "assets"
GAMES_DIR = PUBLIC_ASSETS / "games"
AVATARS_DIR = PUBLIC_ASSETS / "avatars"
ILLUS_DIR = PUBLIC_ASSETS / "illustrations"


def cover_shell(gid: str, c1: str, c2: str, inner: str, bokeh_tint: str = "#FFFFFF") -> str:
    """Shared 320x180 (16:9) 3D Tactile Studio cover canvas with ambient bokeh and unified drop shadow."""
    return f"""
    <svg viewBox="0 0 320 180" width="640" height="360" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg_{gid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="{c1}"/>
          <stop offset="100%" stop-color="{c2}"/>
        </linearGradient>
        <radialGradient id="glow_{gid}" cx="50%" cy="42%" r="58%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </radialGradient>
        <filter id="sh_{gid}" x="-22%" y="-22%" width="144%" height="144%">
          <feDropShadow dx="0" dy="7" stdDeviation="5.5" flood-color="#0B132B" flood-opacity="0.26"/>
        </filter>
        <filter id="shs_{gid}" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#0B132B" flood-opacity="0.22"/>
        </filter>
      </defs>
      <rect width="320" height="180" fill="url(#bg_{gid})"/>
      <rect width="320" height="180" fill="url(#glow_{gid})"/>
      <circle cx="288" cy="20" r="96" fill="{bokeh_tint}" opacity="0.11"/>
      <circle cx="26" cy="170" r="82" fill="#000000" opacity="0.10"/>
      {inner}
    </svg>
    """


def build_game_covers() -> dict[str, str]:
    covers: dict[str, str] = {}

    # 1. CHESS — Electric Cobalt: Isometric 3D board + sculpted ivory King & golden Knight
    covers["chess"] = cover_shell("chess", "#3B82F6", "#1D4ED8", """
      <g filter="url(#sh_chess)" transform="translate(0, -8)">
        <path d="M56,134 L160,172 L264,134 L264,148 L160,186 L56,148 Z" fill="#1E3A8A"/>
        <polygon points="160,96 264,134 160,172 56,134" fill="#EFF6FF"/>
        <polygon points="160,96 212,115 160,134 108,115" fill="#93C5FD"/>
        <polygon points="108,115 160,134 108,153 56,134" fill="#60A5FA"/>
        <polygon points="212,115 264,134 212,153 160,134" fill="#60A5FA"/>
        <!-- White King -->
        <ellipse cx="122" cy="130" rx="23" ry="8.5" fill="#1E3A8A" opacity="0.24"/>
        <ellipse cx="122" cy="123" rx="21" ry="7.5" fill="#FFFFFF"/>
        <path d="M105,121 L111,72 L101,56 L143,56 L133,72 L139,121 Z" fill="#FFFFFF"/>
        <path d="M122,56 L143,56 L133,72 L139,121 L122,121 Z" fill="#DBEAFE" opacity="0.65"/>
        <rect x="109" y="67" width="26" height="6" rx="3" fill="#FACC15"/>
        <rect x="118" y="34" width="8" height="22" rx="4" fill="#FACC15"/>
        <rect x="111" y="40" width="22" height="8" rx="4" fill="#FACC15"/>
        <!-- Gold Knight -->
        <ellipse cx="198" cy="133" rx="21" ry="8" fill="#1E3A8A" opacity="0.24"/>
        <ellipse cx="198" cy="126" rx="19" ry="7" fill="#EAB308"/>
        <path d="M181,124 L185,93 C176,82 183,57 202,53 L210,47 L212,59 L223,71 L214,80 L202,76 C206,90 213,104 215,124 Z" fill="#FACC15"/>
        <path d="M202,53 L210,47 L212,59 L223,71 L214,80 L202,76 C206,90 213,104 215,124 L199,124 Z" fill="#EAB308" opacity="0.32"/>
        <circle cx="204" cy="66" r="2.8" fill="#1E3A8A"/>
      </g>
    """)

    # 2. LUDO — Emerald: Sculpted 3D white board + 4 glossy domed pawns + tilted 3D die
    covers["ludo"] = cover_shell("ludo", "#10B981", "#047857", """
      <g transform="translate(94, 16)" filter="url(#sh_ludo)">
        <rect y="10" width="132" height="132" rx="24" fill="#064E3B" opacity="0.45"/>
        <rect width="132" height="132" rx="24" fill="#FFFFFF"/>
        <rect x="11" y="11" width="48" height="48" rx="13" fill="#EF4444"/>
        <rect x="73" y="11" width="48" height="48" rx="13" fill="#3B82F6"/>
        <rect x="11" y="73" width="48" height="48" rx="13" fill="#FACC15"/>
        <rect x="73" y="73" width="48" height="48" rx="13" fill="#10B981"/>
        <!-- Glossy 3D Domed Pawns -->
        <circle cx="35" cy="35" r="14" fill="#FFFFFF"/><circle cx="35" cy="32" r="8.5" fill="#EF4444"/><circle cx="32" cy="29" r="2.8" fill="#FCA5A5"/>
        <circle cx="97" cy="35" r="14" fill="#FFFFFF"/><circle cx="97" cy="32" r="8.5" fill="#2563EB"/><circle cx="94" cy="29" r="2.8" fill="#93C5FD"/>
        <circle cx="35" cy="97" r="14" fill="#FFFFFF"/><circle cx="35" cy="94" r="8.5" fill="#EAB308"/><circle cx="32" cy="91" r="2.8" fill="#FEF08A"/>
        <circle cx="97" cy="97" r="14" fill="#FFFFFF"/><circle cx="97" cy="94" r="8.5" fill="#059669"/><circle cx="94" cy="91" r="2.8" fill="#6EE7B7"/>
        <!-- Central Tilted 3D Die -->
        <g transform="translate(46, 46) rotate(11 20 20)">
          <rect y="4" width="40" height="40" rx="10" fill="#0F172A"/>
          <rect width="40" height="40" rx="10" fill="#1E293B" stroke="#FFFFFF" stroke-width="3"/>
          <circle cx="12.5" cy="12.5" r="3.2" fill="#FFF"/><circle cx="27.5" cy="12.5" r="3.2" fill="#FFF"/>
          <circle cx="20" cy="20" r="3.2" fill="#FACC15"/>
          <circle cx="12.5" cy="27.5" r="3.2" fill="#FFF"/><circle cx="27.5" cy="27.5" r="3.2" fill="#FFF"/>
        </g>
      </g>
    """)

    # 3. CHECKERS — Burnt Tangerine-Ruby: Angled checkered plinth + stacked ridged crimson/ivory crown kings
    covers["checkers"] = cover_shell("checkers", "#F97316", "#C2410C", """
      <g filter="url(#sh_checkers)" transform="translate(0, -6)">
        <path d="M52,126 L160,166 L268,126 L268,140 L160,180 L52,140 Z" fill="#7C2D12"/>
        <polygon points="160,86 268,126 160,166 52,126" fill="#FFF7ED"/>
        <polygon points="160,86 214,106 160,126 106,106" fill="#FDBA74"/>
        <polygon points="106,106 160,126 106,146 52,126" fill="#EA580C"/>
        <polygon points="214,106 268,126 214,146 160,126" fill="#EA580C"/>
        <!-- Stacked Crimson Double King (Left) -->
        <ellipse cx="120" cy="122" rx="28" ry="12" fill="#7F1D1D"/>
        <rect x="92" y="109" width="56" height="13" fill="#B91C1C"/>
        <ellipse cx="120" cy="109" rx="28" ry="12" fill="#EF4444"/>
        <ellipse cx="120" cy="100" rx="28" ry="12" fill="#991B1B"/>
        <rect x="92" y="86" width="56" height="14" fill="#DC2626"/>
        <ellipse cx="120" cy="86" rx="28" ry="12" fill="#F87171"/>
        <ellipse cx="120" cy="86" rx="21" ry="8.5" fill="#DC2626"/>
        <!-- Gold Crown Emblem on top -->
        <polygon points="109,90 111,79 116,85 120,76 124,85 129,79 131,90" fill="#FACC15"/>
        <!-- Ivory Piece (Right) -->
        <ellipse cx="200" cy="124" rx="26" ry="11" fill="#94A3B8"/>
        <rect x="174" y="110" width="52" height="14" fill="#CBD5E1"/>
        <ellipse cx="200" cy="110" rx="26" ry="11" fill="#FFFFFF"/>
        <ellipse cx="200" cy="110" rx="18" ry="7.5" fill="#E2E8F0"/>
        <circle cx="200" cy="110" r="4" fill="#F59E0B"/>
      </g>
    """)

    # 4. CONNECT FOUR — Royal Cobalt: Standing 3D blue rack + 4-in-a-row glowing golden win + framed dropping disc
    covers["connect-four"] = cover_shell("connect-four", "#2563EB", "#1E3A8A", """
      <g transform="translate(76, 36)" filter="url(#sh_connect-four)">
        <!-- Stand feet -->
        <rect x="-10" y="108" width="24" height="18" rx="6" fill="#172554"/>
        <rect x="154" y="108" width="24" height="18" rx="6" fill="#172554"/>
        <!-- Extruded rack body -->
        <rect x="4" y="10" width="164" height="112" rx="16" fill="#1E40AF"/>
        <rect width="164" height="112" rx="16" fill="#3B82F6" stroke="#93C5FD" stroke-width="2.5"/>
        <!-- Dropping Top Disc cleanly framed above slot 2 -->
        <circle cx="64" cy="-16" r="12" fill="#EF4444" stroke="#FFFFFF" stroke-width="2.5"/>
        <!-- 4x3 Grid of Holes & Glossy Discs -->
        <!-- Row 1 -->
        <circle cx="28" cy="24" r="12.5" fill="#1E3A8A"/>
        <circle cx="64" cy="24" r="12.5" fill="#1E3A8A"/>
        <circle cx="100" cy="24" r="12.5" fill="#EF4444"/><circle cx="96" cy="20" r="3.5" fill="#FCA5A5" opacity="0.7"/>
        <circle cx="136" cy="24" r="12.5" fill="#1E3A8A"/>
        <!-- Row 2 -->
        <circle cx="28" cy="56" r="12.5" fill="#EF4444"/><circle cx="24" cy="52" r="3.5" fill="#FCA5A5" opacity="0.7"/>
        <circle cx="64" cy="56" r="12.5" fill="#EF4444"/><circle cx="60" cy="52" r="3.5" fill="#FCA5A5" opacity="0.7"/>
        <circle cx="100" cy="56" r="12.5" fill="#FACC15"/><circle cx="96" cy="52" r="3.5" fill="#FEF9C3" opacity="0.7"/>
        <circle cx="136" cy="56" r="12.5" fill="#EF4444"/><circle cx="132" cy="52" r="3.5" fill="#FCA5A5" opacity="0.7"/>
        <!-- Row 3: True 4-in-a-row Yellow Victory! -->
        <circle cx="28" cy="88" r="12.5" fill="#FACC15" stroke="#FFFFFF" stroke-width="2"/><circle cx="24" cy="84" r="3.5" fill="#FEF9C3" opacity="0.8"/>
        <circle cx="64" cy="88" r="12.5" fill="#FACC15" stroke="#FFFFFF" stroke-width="2"/><circle cx="60" cy="84" r="3.5" fill="#FEF9C3" opacity="0.8"/>
        <circle cx="100" cy="88" r="12.5" fill="#FACC15" stroke="#FFFFFF" stroke-width="2"/><circle cx="96" cy="84" r="3.5" fill="#FEF9C3" opacity="0.8"/>
        <circle cx="136" cy="88" r="12.5" fill="#FACC15" stroke="#FFFFFF" stroke-width="2"/><circle cx="132" cy="84" r="3.5" fill="#FEF9C3" opacity="0.8"/>
        <!-- Crisp 4-in-a-row glowing beam -->
        <line x1="28" y1="88" x2="136" y2="88" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" opacity="0.82"/>
      </g>
    """)

    # 5. TIC TAC TOE — Vibrant Teal: Tilted 3D molded 3x3 tray + sculpted coral X & sky O + golden win bar
    covers["tic-tac-toe"] = cover_shell("tic-tac-toe", "#0D9488", "#0F766E", """
      <g transform="translate(94, 18) rotate(-4 66 66)" filter="url(#sh_tic-tac-toe)">
        <rect y="10" width="132" height="132" rx="22" fill="#134E4A" opacity="0.5"/>
        <rect width="132" height="132" rx="22" fill="#FFFFFF"/>
        <line x1="46" y1="14" x2="46" y2="118" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
        <line x1="86" y1="14" x2="86" y2="118" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
        <line x1="14" y1="46" x2="118" y2="46" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
        <line x1="14" y1="86" x2="118" y2="86" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
        <!-- Coral Xs (Diagonal Win) -->
        <g stroke="#F43F5E" stroke-width="7.5" stroke-linecap="round">
          <path d="M19,19 L35,35 M35,19 L19,35"/>
          <path d="M58,58 L74,74 M74,58 L58,74"/>
          <path d="M97,97 L113,113 M113,97 L97,113"/>
        </g>
        <!-- Sky Blue Os -->
        <circle cx="105" cy="27" r="10.5" fill="none" stroke="#0EA5E9" stroke-width="7"/>
        <circle cx="27" cy="105" r="10.5" fill="none" stroke="#0EA5E9" stroke-width="7"/>
        <!-- Golden Win Strike -->
        <line x1="16" y1="16" x2="116" y2="116" stroke="#FACC15" stroke-width="6.5" stroke-linecap="round" opacity="0.9"/>
      </g>
    """)

    # 6. UNO — Vivid Scarlet: Fanned 3 classic UNO cards (+2, 7, Reverse)
    covers["uno"] = cover_shell("uno", "#F43F5E", "#BE123C", """
      <g filter="url(#sh_uno)" transform="translate(0, -6)">
        <g transform="translate(68, 32) rotate(-18 34 52)">
          <rect width="66" height="100" rx="13" fill="#FACC15" stroke="#FFFFFF" stroke-width="4.5"/>
          <ellipse cx="33" cy="50" rx="20" ry="32" transform="rotate(20 33 50)" fill="#FFFFFF"/>
          <text x="33" y="59" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="23" fill="#CA8A04">+2</text>
          <text x="12" y="19" font-family="Outfit, sans-serif" font-weight="800" font-size="10" fill="#FFFFFF">+2</text>
        </g>
        <g transform="translate(126, 22) rotate(-2 34 52)">
          <rect width="70" height="106" rx="14" fill="#2563EB" stroke="#FFFFFF" stroke-width="4.5"/>
          <ellipse cx="35" cy="53" rx="21" ry="34" transform="rotate(20 35 53)" fill="#FFFFFF"/>
          <text x="35" y="65" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="33" fill="#2563EB">7</text>
          <text x="12" y="20" font-family="Outfit, sans-serif" font-weight="800" font-size="11" fill="#FFFFFF">7</text>
        </g>
        <g transform="translate(184, 34) rotate(17 34 52)">
          <rect width="66" height="100" rx="13" fill="#10B981" stroke="#FFFFFF" stroke-width="4.5"/>
          <ellipse cx="33" cy="50" rx="20" ry="32" transform="rotate(20 33 50)" fill="#FFFFFF"/>
          <path d="M22,50 A11,11 0 0 1 44,46 L47,42 M44,50 A11,11 0 0 1 22,54 L19,58" fill="none" stroke="#059669" stroke-width="4.8" stroke-linecap="round"/>
          <text x="12" y="19" font-family="Outfit, sans-serif" font-weight="800" font-size="10" fill="#FFFFFF">8</text>
        </g>
      </g>
    """)

    # 7. UNO 2v2 — Royal Berry-Violet: Twin team hands facing off + gleaming gold 2v2 shield badge
    covers["uno-2v2"] = cover_shell("uno-2v2", "#9333EA", "#6D28D9", """
      <g filter="url(#sh_uno-2v2)">
        <!-- Team A (Left: Red & Gold) -->
        <g transform="translate(46, 36) rotate(-14 30 48)">
          <rect width="58" height="88" rx="11" fill="#EF4444" stroke="#FFF" stroke-width="4"/>
          <ellipse cx="29" cy="44" rx="17" ry="28" transform="rotate(18 29 44)" fill="#FFF"/>
          <text x="29" y="53" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="25" fill="#DC2626">9</text>
        </g>
        <g transform="translate(82, 42) rotate(-4 30 48)">
          <rect width="58" height="88" rx="11" fill="#FACC15" stroke="#FFF" stroke-width="4"/>
          <ellipse cx="29" cy="44" rx="17" ry="28" transform="rotate(18 29 44)" fill="#FFF"/>
          <text x="29" y="52" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="20" fill="#B45309">+4</text>
        </g>
        <!-- Team B (Right: Blue & Green) -->
        <g transform="translate(180, 42) rotate(4 30 48)">
          <rect width="58" height="88" rx="11" fill="#2563EB" stroke="#FFF" stroke-width="4"/>
          <ellipse cx="29" cy="44" rx="17" ry="28" transform="rotate(18 29 44)" fill="#FFF"/>
          <text x="29" y="53" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="25" fill="#2563EB">5</text>
        </g>
        <g transform="translate(216, 36) rotate(14 30 48)">
          <rect width="58" height="88" rx="11" fill="#10B981" stroke="#FFF" stroke-width="4"/>
          <ellipse cx="29" cy="44" rx="17" ry="28" transform="rotate(18 29 44)" fill="#FFF"/>
          <text x="29" y="52" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="20" fill="#059669">+2</text>
        </g>
        <!-- Central Gold 2v2 Shield Crest -->
        <g transform="translate(130, 56)">
          <path d="M30,0 L56,11 L56,34 C56,52 44,64 30,70 C16,64 4,52 4,34 L4,11 Z" fill="#0F172A" stroke="#FACC15" stroke-width="4"/>
          <text x="30" y="42" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="20" fill="#FACC15">2v2</text>
        </g>
      </g>
    """)

    # 8. SUDOKU — Periwinkle Indigo: Tilted 3D molded 3x3 tile tray with crisp numbers & golden target 5
    covers["sudoku"] = cover_shell("sudoku", "#6366F1", "#4338CA", """
      <g transform="translate(94, 16) rotate(-4 66 66)" filter="url(#sh_sudoku)">
        <rect y="10" width="132" height="132" rx="22" fill="#312E81" opacity="0.48"/>
        <rect width="132" height="132" rx="22" fill="#FFFFFF"/>
        <g font-family="Outfit, sans-serif" font-weight="800" font-size="21" text-anchor="middle">
          <rect x="12" y="12" width="32" height="32" rx="8.5" fill="#EEF2FF"/><text x="28" y="35.5" fill="#3730A3">8</text>
          <rect x="50" y="12" width="32" height="32" rx="8.5" fill="#6366F1"/><text x="66" y="35.5" fill="#FFFFFF">1</text>
          <rect x="88" y="12" width="32" height="32" rx="8.5" fill="#EEF2FF"/><text x="104" y="35.5" fill="#3730A3">6</text>
          <rect x="12" y="50" width="32" height="32" rx="8.5" fill="#EEF2FF"/><text x="28" y="73.5" fill="#3730A3">3</text>
          <rect x="50" y="50" width="32" height="32" rx="8.5" fill="#FACC15" stroke="#CA8A04" stroke-width="2.5"/><text x="66" y="73.5" fill="#0F172A">5</text>
          <rect x="88" y="50" width="32" height="32" rx="8.5" fill="#34D399"/><text x="104" y="73.5" fill="#064E3B">7</text>
          <rect x="12" y="88" width="32" height="32" rx="8.5" fill="#FB7185"/><text x="28" y="111.5" fill="#FFFFFF">4</text>
          <rect x="50" y="88" width="32" height="32" rx="8.5" fill="#EEF2FF"/><text x="66" y="111.5" fill="#3730A3">9</text>
          <rect x="88" y="88" width="32" height="32" rx="8.5" fill="#EEF2FF"/><text x="104" y="111.5" fill="#3730A3">2</text>
        </g>
      </g>
    """)

    # 9. NUMBER SEQUENCE — Sky Cerulean: Ascending 3D glossy number blocks 2, 4, 8, 16 -> ?
    covers["number-sequence"] = cover_shell("number-sequence", "#0284C7", "#0369A1", """
      <g filter="url(#sh_number-sequence)">
        <path d="M56,120 Q135,58 244,58" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-dasharray="6 6" opacity="0.5"/>
        <g font-family="Outfit, sans-serif" font-weight="800" text-anchor="middle">
          <!-- Block 1: 2 -->
          <g transform="translate(36, 98)">
            <rect y="7" width="44" height="44" rx="12" fill="#075985"/><rect width="44" height="44" rx="12" fill="#FFFFFF"/>
            <text x="22" y="30" font-size="22" fill="#0369A1">2</text>
          </g>
          <!-- Block 2: 4 -->
          <g transform="translate(92, 82)">
            <rect y="7" width="46" height="46" rx="12" fill="#075985"/><rect width="46" height="46" rx="12" fill="#E0F2FE"/>
            <text x="23" y="31" font-size="22" fill="#0369A1">4</text>
          </g>
          <!-- Block 3: 8 -->
          <g transform="translate(150, 66)">
            <rect y="7" width="48" height="48" rx="13" fill="#075985"/><rect width="48" height="48" rx="13" fill="#FFFFFF"/>
            <text x="24" y="32" font-size="23" fill="#0284C7">8</text>
          </g>
          <!-- Block 4: 16 -->
          <g transform="translate(210, 50)">
            <rect y="7" width="52" height="52" rx="14" fill="#CA8A04"/><rect width="52" height="52" rx="14" fill="#FACC15" stroke="#FFFFFF" stroke-width="3"/>
            <text x="26" y="35" font-size="24" fill="#0F172A">?</text>
          </g>
        </g>
        <!-- Multiplier pill -->
        <rect x="116" y="136" width="88" height="24" rx="12" fill="#0F172A" opacity="0.72"/>
        <text x="160" y="152.5" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="12.5" fill="#FACC15">×2 PATTERN</text>
      </g>
    """)

    # 10. WORD SCRAMBLE — Coral Tangerine: 4 sculpted 3D letter tiles M-I-N-D with swap arrows
    covers["word-scramble"] = cover_shell("word-scramble", "#FB923C", "#EA580C", """
      <g filter="url(#sh_word-scramble)">
        <!-- Curved Swap Arcs -->
        <path d="M88,52 Q160,18 228,50" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.78"/>
        <polygon points="228,50 218,40 216,52" fill="#FFFFFF" opacity="0.85"/>
        <path d="M226,136 Q160,164 90,136" fill="none" stroke="#FEF08A" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
        <polygon points="90,136 100,146 102,134" fill="#FEF08A" opacity="0.9"/>
        <!-- 4 Tactile Letter Tiles -->
        <g font-family="Outfit, sans-serif" font-weight="800" text-anchor="middle">
          <g transform="translate(38, 66) rotate(-7 26 26)">
            <rect y="7" width="54" height="56" rx="14" fill="#9A3412" opacity="0.5"/>
            <rect width="54" height="56" rx="14" fill="#FFFFFF"/>
            <text x="27" y="38" font-size="28" fill="#0F172A">M</text>
            <text x="43" y="49" font-size="9" fill="#94A3B8">3</text>
          </g>
          <g transform="translate(102, 56) rotate(5 26 26)">
            <rect y="7" width="54" height="56" rx="14" fill="#CA8A04"/>
            <rect width="54" height="56" rx="14" fill="#FACC15"/>
            <text x="27" y="38" font-size="28" fill="#0F172A">I</text>
            <text x="43" y="49" font-size="9" fill="#854D0E">1</text>
          </g>
          <g transform="translate(166, 66) rotate(-4 26 26)">
            <rect y="7" width="54" height="56" rx="14" fill="#9A3412" opacity="0.5"/>
            <rect width="54" height="56" rx="14" fill="#FFFFFF"/>
            <text x="27" y="38" font-size="28" fill="#0F172A">N</text>
            <text x="43" y="49" font-size="9" fill="#94A3B8">1</text>
          </g>
          <g transform="translate(228, 56) rotate(8 26 26)">
            <rect y="7" width="54" height="56" rx="14" fill="#047857"/>
            <rect width="54" height="56" rx="14" fill="#10B981"/>
            <text x="27" y="38" font-size="28" fill="#FFFFFF">D</text>
            <text x="43" y="49" font-size="9" fill="#D1FAE5">2</text>
          </g>
        </g>
      </g>
    """)

    # 11. SHAPE ROTATION — Vivid Violet: Sculpted 3D polyomino blocks + glossy circular rotation arc
    covers["shape-rotation"] = cover_shell("shape-rotation", "#8B5CF6", "#5B21B6", """
      <g filter="url(#sh_shape-rotation)">
        <!-- Rotation Ring -->
        <circle cx="160" cy="92" r="62" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="140 50" stroke-linecap="round" opacity="0.45"/>
        <polygon points="214,60 227,76 206,77" fill="#FACC15"/>
        <polygon points="106,124 93,108 114,107" fill="#34D399"/>
        <!-- 3D L-Polyomino (Left tilted) -->
        <g transform="translate(88, 50) rotate(-14 36 40)">
          <rect x="0" y="8" width="32" height="84" rx="9" fill="#CA8A04"/>
          <rect x="0" y="56" width="66" height="36" rx="9" fill="#CA8A04"/>
          <rect x="0" y="0" width="32" height="84" rx="9" fill="#FACC15" stroke="#FFFFFF" stroke-width="2.5"/>
          <rect x="0" y="48" width="66" height="36" rx="9" fill="#FACC15" stroke="#FFFFFF" stroke-width="2.5"/>
          <line x1="2" y1="48" x2="30" y2="48" stroke="#EAB308" stroke-width="2"/>
          <line x1="33" y1="50" x2="33" y2="82" stroke="#EAB308" stroke-width="2"/>
        </g>
        <!-- Rotated Ghost / Matching T-Block (Right) -->
        <g transform="translate(174, 54) rotate(18 32 34)">
          <rect x="0" y="8" width="76" height="28" rx="8" fill="#047857"/>
          <rect x="24" y="8" width="28" height="62" rx="8" fill="#047857"/>
          <rect x="0" y="0" width="76" height="28" rx="8" fill="#34D399" stroke="#FFFFFF" stroke-width="2.5"/>
          <rect x="24" y="0" width="28" height="62" rx="8" fill="#34D399" stroke="#FFFFFF" stroke-width="2.5"/>
        </g>
      </g>
    """)

    # 12. SPOT DIFFERENCE — Mint Jade: Twin rounded mini-scene cards + gleaming magnifying glass on the difference
    covers["spot-difference"] = cover_shell("spot-difference", "#10B981", "#065F46", """
      <g filter="url(#sh_spot-difference)">
        <!-- Left Card -->
        <g transform="translate(46, 36)">
          <rect y="7" width="102" height="108" rx="16" fill="#064E3B" opacity="0.45"/>
          <rect width="102" height="108" rx="16" fill="#FFFFFF"/>
          <rect x="10" y="10" width="82" height="88" rx="11" fill="#ECFDF5"/>
          <circle cx="32" cy="34" r="11" fill="#FACC15"/>
          <polygon points="18,86 44,48 68,86" fill="#10B981"/>
          <polygon points="52,86 72,58 90,86" fill="#059669"/>
          <circle cx="72" cy="32" r="6" fill="#38BDF8"/>
        </g>
        <!-- Right Card (Spot the Difference: pink star instead of blue circle!) -->
        <g transform="translate(172, 36)">
          <rect y="7" width="102" height="108" rx="16" fill="#064E3B" opacity="0.45"/>
          <rect width="102" height="108" rx="16" fill="#FFFFFF"/>
          <rect x="10" y="10" width="82" height="88" rx="11" fill="#ECFDF5"/>
          <circle cx="32" cy="34" r="11" fill="#FACC15"/>
          <polygon points="18,86 44,48 68,86" fill="#10B981"/>
          <polygon points="52,86 72,58 90,86" fill="#059669"/>
          <polygon points="72,21 75,29 83,32 75,35 72,43 69,35 61,32 69,29" fill="#F43F5E"/>
        </g>
        <!-- Magnifying Loupe centered over the difference -->
        <g transform="translate(216, 40)">
          <line x1="42" y1="42" x2="64" y2="66" stroke="#0F172A" stroke-width="11" stroke-linecap="round"/>
          <line x1="42" y1="42" x2="64" y2="66" stroke="#FACC15" stroke-width="6" stroke-linecap="round"/>
          <circle cx="28" cy="28" r="24" fill="#FFFFFF" fill-opacity="0.22" stroke="#FACC15" stroke-width="6"/>
          <path d="M16,18 A16,16 0 0 1 28,12" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
        </g>
      </g>
    """)

    # 13. MATH CHALLENGE — Warm Amber: Clean dark readout pill (below badge!) + 3 tactile calculator keys
    covers["math-challenge"] = cover_shell("math-challenge", "#F59E0B", "#D97706", """
      <g filter="url(#sh_math-challenge)">
        <rect x="64" y="28" width="152" height="36" rx="18" fill="#0F172A"/>
        <text x="140" y="52" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="18" fill="#FACC15">12 × 8 = 96</text>
        <g transform="translate(56, 80)">
          <rect y="8" width="58" height="58" rx="15" fill="#B45309" opacity="0.5"/>
          <rect width="58" height="58" rx="15" fill="#FFFFFF"/>
          <path d="M19,29 H39 M29,19 V39" stroke="#D97706" stroke-width="6.5" stroke-linecap="round"/>
        </g>
        <g transform="translate(131, 74)">
          <rect y="8" width="58" height="58" rx="15" fill="#0F172A"/>
          <rect width="58" height="58" rx="15" fill="#1E293B"/>
          <path d="M20,20 L38,38 M38,20 L20,38" stroke="#FACC15" stroke-width="6.5" stroke-linecap="round"/>
        </g>
        <g transform="translate(206, 80)">
          <rect y="8" width="58" height="58" rx="15" fill="#047857"/>
          <rect width="58" height="58" rx="15" fill="#10B981"/>
          <path d="M19,23 H39 M19,35 H39" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round"/>
        </g>
      </g>
    """)

    # 14. IQ LOGIC — Deep Ultramarine: 3x3 geometric reasoning matrix with glowing golden ? cube
    covers["iq-logic"] = cover_shell("iq-logic", "#4F46E5", "#312E81", """
      <g transform="translate(94, 18)" filter="url(#sh_iq-logic)">
        <rect y="10" width="132" height="132" rx="22" fill="#1E1B4B" opacity="0.55"/>
        <rect width="132" height="132" rx="22" fill="#FFFFFF"/>
        <!-- Row 1: Circles -->
        <rect x="12" y="12" width="32" height="32" rx="8" fill="#EEF2FF"/><circle cx="28" cy="28" r="8" fill="#4F46E5"/>
        <rect x="50" y="12" width="32" height="32" rx="8" fill="#EEF2FF"/><circle cx="66" cy="28" r="8" fill="#0EA5E9"/>
        <rect x="88" y="12" width="32" height="32" rx="8" fill="#EEF2FF"/><circle cx="104" cy="28" r="8" fill="#10B981"/>
        <!-- Row 2: Diamonds -->
        <rect x="12" y="50" width="32" height="32" rx="8" fill="#EEF2FF"/><polygon points="28,57 36,66 28,75 20,66" fill="#0EA5E9"/>
        <rect x="50" y="50" width="32" height="32" rx="8" fill="#EEF2FF"/><polygon points="66,57 74,66 66,75 58,66" fill="#10B981"/>
        <rect x="88" y="50" width="32" height="32" rx="8" fill="#EEF2FF"/><polygon points="104,57 112,66 104,75 96,66" fill="#4F46E5"/>
        <!-- Row 3: Triangles + Golden ? -->
        <rect x="12" y="88" width="32" height="32" rx="8" fill="#EEF2FF"/><polygon points="28,96 36,112 20,112" fill="#10B981"/>
        <rect x="50" y="88" width="32" height="32" rx="8" fill="#EEF2FF"/><polygon points="66,96 74,112 58,112" fill="#4F46E5"/>
        <rect x="88" y="88" width="32" height="32" rx="8" fill="#FACC15" stroke="#CA8A04" stroke-width="2.5"/>
        <text x="104" y="111.5" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="21" fill="#0F172A">?</text>
      </g>
    """)

    # 15. MEMORY MATCH — Berry Rose: Fanned back cards + 2 flipped matching star cards + emerald check spark
    covers["memory-match"] = cover_shell("memory-match", "#EC4899", "#BE185D", """
      <g filter="url(#sh_memory-match)">
        <rect x="48" y="38" width="66" height="90" rx="14" transform="rotate(-13 81 83)" fill="#FFF" fill-opacity="0.34" stroke="#FFF" stroke-width="2"/>
        <rect x="206" y="38" width="66" height="90" rx="14" transform="rotate(13 239 83)" fill="#FFF" fill-opacity="0.34" stroke="#FFF" stroke-width="2"/>
        <g transform="translate(80, 26) rotate(-6 38 54)">
          <rect y="6" width="76" height="108" rx="15" fill="#831843" opacity="0.38"/>
          <rect width="76" height="108" rx="15" fill="#FFFFFF"/>
          <rect x="7" y="7" width="62" height="94" rx="10" fill="#FDF2F8"/>
          <polygon points="38,26 46,46 64,54 46,62 38,82 30,62 12,54 30,46" fill="#EC4899"/>
        </g>
        <g transform="translate(164, 34) rotate(8 38 54)">
          <rect y="6" width="76" height="108" rx="15" fill="#831843" opacity="0.38"/>
          <rect width="76" height="108" rx="15" fill="#FFFFFF"/>
          <rect x="7" y="7" width="62" height="94" rx="10" fill="#FEFCE8"/>
          <polygon points="38,26 46,46 64,54 46,62 38,82 30,62 12,54 30,46" fill="#FACC15"/>
        </g>
        <circle cx="160" cy="30" r="14" fill="#10B981" stroke="#FFFFFF" stroke-width="3"/>
        <path d="M154,30 L158.5,34.5 L167,25.5" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    """)

    # 16. VISUAL SEARCH — Tropical Cyan: 4x3 grid of shapes with a bright golden target spotlight
    covers["visual-search"] = cover_shell("visual-search", "#06B6D4", "#0E7490", """
      <g transform="translate(72, 24)" filter="url(#sh_visual-search)">
        <rect y="9" width="176" height="126" rx="20" fill="#155E75" opacity="0.5"/>
        <rect width="176" height="126" rx="20" fill="#FFFFFF"/>
        <!-- 4x3 grid of uniform cyan circles, except (2,1) is coral star under gold ring -->
        <g fill="#CFFAFE">
          <rect x="14" y="14" width="32" height="28" rx="7"/><rect x="53" y="14" width="32" height="28" rx="7"/><rect x="92" y="14" width="32" height="28" rx="7"/><rect x="131" y="14" width="32" height="28" rx="7"/>
          <rect x="14" y="49" width="32" height="28" rx="7"/><rect x="53" y="49" width="32" height="28" rx="7"/><rect x="131" y="49" width="32" height="28" rx="7"/>
          <rect x="14" y="84" width="32" height="28" rx="7"/><rect x="53" y="84" width="32" height="28" rx="7"/><rect x="92" y="84" width="32" height="28" rx="7"/><rect x="131" y="84" width="32" height="28" rx="7"/>
        </g>
        <g fill="#0891B2">
          <circle cx="30" cy="28" r="6"/><circle cx="69" cy="28" r="6"/><circle cx="108" cy="28" r="6"/><circle cx="147" cy="28" r="6"/>
          <circle cx="30" cy="63" r="6"/><circle cx="69" cy="63" r="6"/><circle cx="147" cy="63" r="6"/>
          <circle cx="30" cy="98" r="6"/><circle cx="69" cy="98" r="6"/><circle cx="108" cy="98" r="6"/><circle cx="147" cy="98" r="6"/>
        </g>
        <!-- Odd-one-out Spotlight Target -->
        <rect x="90" y="47" width="36" height="32" rx="8" fill="#FEF08A" stroke="#F59E0B" stroke-width="3"/>
        <polygon points="108,52 111,60 119,63 111,66 108,74 105,66 97,63 105,60" fill="#F43F5E"/>
        <circle cx="108" cy="63" r="24" fill="none" stroke="#FACC15" stroke-width="4" stroke-dasharray="9 6"/>
      </g>
    """)

    # 17. ATTENTION CHALLENGE (Stroop) — Vivid Magenta-Plum: Layered Stroop color-word cards + focus pips
    covers["attention-challenge"] = cover_shell("attention-challenge", "#C026D3", "#86198F", """
      <g filter="url(#sh_attention-challenge)">
        <!-- Back Tilted Card (GOLD cleanly legible above) -->
        <g transform="translate(56, 22) rotate(-5 72 34)">
          <rect width="144" height="62" rx="15" fill="#1E293B" stroke="#FACC15" stroke-width="3"/>
          <text x="72" y="40" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="26" fill="#38BDF8">GOLD</text>
        </g>
        <!-- Foreground Card -->
        <g transform="translate(106, 78) rotate(4 80 39)">
          <rect y="7" width="160" height="74" rx="18" fill="#701A75" opacity="0.5"/>
          <rect width="160" height="74" rx="18" fill="#FFFFFF"/>
          <text x="80" y="45" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="29" fill="#10B981">BERRY</text>
          <!-- 4 Stroop Dot Swatches -->
          <circle cx="50" cy="61" r="5" fill="#FACC15"/><circle cx="70" cy="61" r="5" fill="#3B82F6"/>
          <circle cx="90" cy="61" r="5" fill="#10B981" stroke="#0F172A" stroke-width="2"/><circle cx="110" cy="61" r="5" fill="#EC4899"/>
        </g>
      </g>
    """)

    # 18. REACTION TEST — Deep Electric Slate + Radiant Sunburst Go Signal Pad & Lightning Bolt
    covers["reaction-test"] = cover_shell("reaction-test", "#1E293B", "#0F172A", """
      <g filter="url(#sh_reaction-test)">
        <!-- Outer Pulse Rings -->
        <circle cx="160" cy="90" r="68" fill="#FACC15" opacity="0.14"/>
        <circle cx="160" cy="90" r="54" fill="#FACC15" opacity="0.26"/>
        <!-- Glossy Gold Chronometer Pad -->
        <circle cx="160" cy="94" r="46" fill="#CA8A04"/>
        <circle cx="160" cy="88" r="46" fill="#FACC15" stroke="#FFFFFF" stroke-width="3.5"/>
        <!-- Crisp Dark Lightning Bolt -->
        <polygon points="165,58 143,92 159,92 153,118 178,82 162,82" fill="#0F172A"/>
        <!-- Telemetry Pill -->
        <rect x="114" y="142" width="92" height="24" rx="12" fill="#10B981"/>
        <text x="160" y="158.5" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="13" fill="#FFFFFF">186 ms</text>
      </g>
    """, bokeh_tint="#FACC15")

    # 19. QUIZ BATTLE — Bright Azure: Glowing ? buzzer sphere + 4 answer bars with B green checkmark
    covers["quiz-battle"] = cover_shell("quiz-battle", "#0EA5E9", "#0369A1", """
      <g filter="url(#sh_quiz-battle)">
        <circle cx="108" cy="92" r="52" fill="#FFFFFF"/>
        <circle cx="108" cy="92" r="41" fill="#FACC15"/>
        <text x="108" y="108" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="48" fill="#0F172A">?</text>
        <g transform="translate(178, 36)">
          <rect width="94" height="22" rx="11" fill="#FFFFFF" opacity="0.92"/><circle cx="13" cy="11" r="6.5" fill="#EF4444"/><rect x="26" y="8" width="52" height="6" rx="3" fill="#CBD5E1"/>
          <rect y="30" width="94" height="24" rx="12" fill="#10B981" stroke="#FFFFFF" stroke-width="2.5"/><circle cx="13" cy="42" r="6.5" fill="#FFFFFF"/><path d="M10,42 L12.5,44.5 L16.5,39.5" fill="none" stroke="#10B981" stroke-width="2.3" stroke-linecap="round"/><rect x="26" y="39" width="54" height="6" rx="3" fill="#FFFFFF"/>
          <rect y="62" width="94" height="22" rx="11" fill="#FFFFFF" opacity="0.92"/><circle cx="13" cy="73" r="6.5" fill="#3B82F6"/><rect x="26" y="70" width="46" height="6" rx="3" fill="#CBD5E1"/>
          <rect y="92" width="94" height="22" rx="11" fill="#FFFFFF" opacity="0.92"/><circle cx="13" cy="103" r="6.5" fill="#F59E0B"/><rect x="26" y="100" width="40" height="6" rx="3" fill="#CBD5E1"/>
        </g>
      </g>
    """)

    # 20. MEMORY BATTLE — Crimson-Coral: Twin opposing player boards split by golden VS bolt medallion
    covers["memory-battle"] = cover_shell("memory-battle", "#E11D48", "#9F1239", """
      <g filter="url(#sh_memory-battle)">
        <!-- Left Player Tray (Cobalt) -->
        <g transform="translate(40, 38) rotate(-5 46 52)">
          <rect y="7" width="94" height="104" rx="16" fill="#1E3A8A" opacity="0.5"/>
          <rect width="94" height="104" rx="16" fill="#FFFFFF"/>
          <rect x="10" y="10" width="33" height="38" rx="8" fill="#3B82F6"/>
          <rect x="51" y="10" width="33" height="38" rx="8" fill="#DBEAFE"/>
          <polygon points="67.5,20 72,27 78,29 72,31 67.5,38 63,31 57,29 63,27" fill="#2563EB"/>
          <rect x="10" y="56" width="33" height="38" rx="8" fill="#DBEAFE"/>
          <polygon points="26.5,66 31,73 37,75 31,77 26.5,84 22,77 16,75 22,73" fill="#2563EB"/>
          <rect x="51" y="56" width="33" height="38" rx="8" fill="#3B82F6"/>
        </g>
        <!-- Right Player Tray (Emerald/Gold) -->
        <g transform="translate(186, 38) rotate(5 46 52)">
          <rect y="7" width="94" height="104" rx="16" fill="#065F46" opacity="0.5"/>
          <rect width="94" height="104" rx="16" fill="#FFFFFF"/>
          <rect x="10" y="10" width="33" height="38" rx="8" fill="#FEF3C7"/>
          <circle cx="26.5" cy="29" r="9" fill="#F59E0B"/>
          <rect x="51" y="10" width="33" height="38" rx="8" fill="#10B981"/>
          <rect x="10" y="56" width="33" height="38" rx="8" fill="#10B981"/>
          <rect x="51" y="56" width="33" height="38" rx="8" fill="#FEF3C7"/>
          <circle cx="67.5" cy="75" r="9" fill="#F59E0B"/>
        </g>
        <!-- Central Golden VS Medallion -->
        <circle cx="160" cy="90" r="24" fill="#0F172A" stroke="#FACC15" stroke-width="4"/>
        <text x="160" y="97.5" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="20" fill="#FACC15">VS</text>
      </g>
    """)

    # 21. TYPING RACE — Emerald Teal: Speed track (clear of corner badge!) + sculpted MIND mechanical keyboard
    covers["typing-race"] = cover_shell("typing-race", "#14B8A6", "#0F766E", """
      <g filter="url(#sh_typing-race)">
        <!-- WPM Speed Track (positioned cleanly below top-right badge) -->
        <rect x="44" y="36" width="232" height="24" rx="12" fill="#0F172A" opacity="0.42"/>
        <rect x="48" y="40" width="146" height="16" rx="8" fill="#FACC15"/>
        <circle cx="192" cy="48" r="11" fill="#FFFFFF"/>
        <text x="240" y="52.5" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="12" fill="#FFFFFF">84 WPM</text>
        <!-- Tactile Mechanical Keyboard -->
        <rect x="44" y="76" width="232" height="84" rx="18" fill="#0F766E" opacity="0.5"/>
        <rect x="44" y="70" width="232" height="84" rx="18" fill="#FFFFFF"/>
        <g font-family="Outfit, sans-serif" font-weight="800" font-size="15" text-anchor="middle">
          <rect x="60" y="83" width="42" height="30" rx="8" fill="#CBD5E1"/><rect x="60" y="79" width="42" height="28" rx="8" fill="#0F172A"/><text x="81" y="98" fill="#FFFFFF">M</text>
          <rect x="110" y="83" width="42" height="30" rx="8" fill="#CBD5E1"/><rect x="110" y="79" width="42" height="28" rx="8" fill="#0F172A"/><text x="131" y="98" fill="#FFFFFF">I</text>
          <rect x="160" y="83" width="42" height="30" rx="8" fill="#CA8A04"/><rect x="160" y="79" width="42" height="28" rx="8" fill="#FACC15"/><text x="181" y="98" fill="#0F172A">N</text>
          <rect x="210" y="83" width="48" height="30" rx="8" fill="#CBD5E1"/><rect x="210" y="79" width="48" height="28" rx="8" fill="#0F172A"/><text x="234" y="98" fill="#FFFFFF">D</text>
        </g>
        <rect x="86" y="122" width="148" height="18" rx="9" fill="#14B8A6"/>
      </g>
    """)

    return covers


def avatar_shell(aid: str, c1: str, c2: str, inner: str) -> str:
    """Shared 128x128 3D Glossy Vinyl Mascot Avatar shell (2x rendered at 512x512 -> 256x256 WebP)."""
    return f"""
    <svg viewBox="0 0 128 128" width="512" height="512" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="abg_{aid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="{c1}"/>
          <stop offset="100%" stop-color="{c2}"/>
        </linearGradient>
        <radialGradient id="aglow_{aid}" cx="35%" cy="22%" r="65%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </radialGradient>
        <filter id="ash_{aid}" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="4.5" flood-color="#0F172A" flood-opacity="0.24"/>
        </filter>
      </defs>
      <rect width="128" height="128" fill="url(#abg_{aid})"/>
      <rect width="128" height="128" fill="url(#aglow_{aid})"/>
      <circle cx="104" cy="22" r="36" fill="#FFFFFF" opacity="0.16"/>
      <circle cx="18" cy="116" r="32" fill="#000000" opacity="0.09"/>
      <g filter="url(#ash_{aid})">{inner}</g>
    </svg>
    """


def build_avatars() -> dict[str, str]:
    av: dict[str, str] = {}

    # avatar-01: Fox Tactician
    av["avatar-01"] = avatar_shell("01", "#FF8A4C", "#EA580C", """
      <polygon points="24,58 34,18 58,44" fill="#FB923C"/>
      <polygon points="104,58 94,18 70,44" fill="#FB923C"/>
      <polygon points="32,50 37,29 52,44" fill="#FEF3C7"/>
      <polygon points="96,50 91,29 76,44" fill="#FEF3C7"/>
      <ellipse cx="64" cy="72" rx="38" ry="32" fill="#FB923C"/>
      <ellipse cx="52" cy="52" rx="16" ry="8" fill="#FDBA74" opacity="0.45"/>
      <path d="M27,75 Q44,67 64,89 Q84,67 101,75 Q98,104 64,104 Q30,104 27,75 Z" fill="#FFFFFF"/>
      <circle cx="49" cy="66" r="5.5" fill="#0F172A"/><circle cx="47" cy="64" r="2" fill="#FFFFFF"/>
      <circle cx="79" cy="66" r="5.5" fill="#0F172A"/><circle cx="77" cy="64" r="2" fill="#FFFFFF"/>
      <ellipse cx="38" cy="78" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.65"/>
      <ellipse cx="90" cy="78" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.65"/>
      <polygon points="58,78 70,78 64,85" fill="#0F172A"/>
      <path d="M57,89 Q64,95 71,89" fill="none" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round"/>
    """)

    # avatar-02: Owl Scholar (with gold spectacles)
    av["avatar-02"] = avatar_shell("02", "#10B981", "#047857", """
      <polygon points="30,52 28,24 54,39" fill="#1E293B"/>
      <polygon points="98,52 100,24 74,39" fill="#1E293B"/>
      <ellipse cx="64" cy="72" rx="37" ry="34" fill="#1E293B"/>
      <ellipse cx="64" cy="88" rx="23" ry="17" fill="#ECFDF5"/>
      <!-- Gold Spectacles -->
      <circle cx="49" cy="65" r="15" fill="#FFFFFF" stroke="#FACC15" stroke-width="4.5"/>
      <circle cx="79" cy="65" r="15" fill="#FFFFFF" stroke="#FACC15" stroke-width="4.5"/>
      <line x1="63" y1="65" x2="65" y2="65" stroke="#FACC15" stroke-width="5"/>
      <circle cx="49" cy="65" r="5.8" fill="#0F172A"/><circle cx="47" cy="63" r="2" fill="#FFFFFF"/>
      <circle cx="79" cy="65" r="5.8" fill="#0F172A"/><circle cx="77" cy="63" r="2" fill="#FFFFFF"/>
      <polygon points="58,75 70,75 64,85" fill="#F59E0B"/>
    """)

    # avatar-03: Ginger Cat (with tiny gold crown)
    av["avatar-03"] = avatar_shell("03", "#6366F1", "#4338CA", """
      <polygon points="28,62 34,26 56,48" fill="#F59E0B"/>
      <polygon points="100,62 94,26 72,48" fill="#F59E0B"/>
      <polygon points="35,54 39,35 51,48" fill="#FDA4AF"/>
      <polygon points="93,54 89,35 77,48" fill="#FDA4AF"/>
      <ellipse cx="64" cy="75" rx="36" ry="31" fill="#F59E0B"/>
      <ellipse cx="64" cy="84" rx="22" ry="17" fill="#FEF3C7"/>
      <!-- Tabby forehead stripes -->
      <rect x="61" y="46" width="6" height="12" rx="3" fill="#B45309"/>
      <rect x="51" y="48" width="5" height="9" rx="2.5" fill="#B45309"/>
      <rect x="72" y="48" width="5" height="9" rx="2.5" fill="#B45309"/>
      <!-- Tiny Golden Crown -->
      <polygon points="48,40 52,23 60,33 64,19 68,33 76,23 80,40" fill="#FACC15"/>
      <circle cx="49" cy="72" r="5.5" fill="#0F172A"/><circle cx="47" cy="70" r="2" fill="#FFFFFF"/>
      <circle cx="79" cy="72" r="5.5" fill="#0F172A"/><circle cx="77" cy="70" r="2" fill="#FFFFFF"/>
      <ellipse cx="38" cy="81" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.8"/>
      <ellipse cx="90" cy="81" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.8"/>
      <polygon points="60,80 68,80 64,85" fill="#EC4899"/>
      <path d="M57,88 Q64,93 71,88" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round"/>
    """)

    # avatar-04: Shiba Sprinter (with electric blue headband!)
    av["avatar-04"] = avatar_shell("04", "#F59E0B", "#D97706", """
      <polygon points="27,56 35,20 57,44" fill="#FDBA74"/>
      <polygon points="101,56 93,20 71,44" fill="#FDBA74"/>
      <polygon points="34,50 38,30 51,44" fill="#FFF7ED"/>
      <polygon points="94,50 90,30 77,44" fill="#FFF7ED"/>
      <ellipse cx="64" cy="73" rx="37" ry="32" fill="#FDBA74"/>
      <path d="M30,76 Q46,72 64,84 Q82,72 98,76 Q96,105 64,105 Q32,105 30,76 Z" fill="#FFFFFF"/>
      <!-- Blue Athletic Headband -->
      <path d="M29,56 Q64,46 99,56 L99,64 Q64,54 29,64 Z" fill="#2563EB"/>
      <circle cx="64" cy="54" r="5" fill="#FACC15"/>
      <!-- Cute Shiba Eyebrow Dots & Eyes -->
      <ellipse cx="48" cy="64" rx="4.5" ry="2.6" fill="#FFFFFF"/>
      <ellipse cx="80" cy="64" rx="4.5" ry="2.6" fill="#FFFFFF"/>
      <circle cx="48" cy="72" r="5.2" fill="#0F172A"/><circle cx="46.5" cy="70" r="1.8" fill="#FFFFFF"/>
      <circle cx="80" cy="72" r="5.2" fill="#0F172A"/><circle cx="78.5" cy="70" r="1.8" fill="#FFFFFF"/>
      <ellipse cx="64" cy="82" rx="6" ry="4.2" fill="#0F172A"/>
      <path d="M55,90 Q64,97 73,90" fill="none" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round"/>
    """)

    # avatar-05: Bear Keeper (plush cobalt backdrop + cozy yellow scarf)
    av["avatar-05"] = avatar_shell("05", "#3B82F6", "#1D4ED8", """
      <circle cx="34" cy="38" r="15" fill="#78350F"/><circle cx="34" cy="38" r="8" fill="#FDE68A"/>
      <circle cx="94" cy="38" r="15" fill="#78350F"/><circle cx="94" cy="38" r="8" fill="#FDE68A"/>
      <ellipse cx="64" cy="70" rx="38" ry="34" fill="#92400E"/>
      <ellipse cx="64" cy="80" rx="19" ry="14" fill="#FEF3C7"/>
      <circle cx="48" cy="64" r="5.5" fill="#0F172A"/><circle cx="46" cy="62" r="2" fill="#FFFFFF"/>
      <circle cx="80" cy="64" r="5.5" fill="#0F172A"/><circle cx="78" cy="62" r="2" fill="#FFFFFF"/>
      <ellipse cx="64" cy="75" rx="6.5" ry="4.5" fill="#0F172A"/>
      <path d="M57,83 Q64,89 71,83" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round"/>
      <!-- Cozy Yellow Scarf -->
      <rect x="34" y="92" width="60" height="13" rx="6.5" fill="#FACC15"/>
      <rect x="74" y="97" width="14" height="15" rx="6" fill="#EAB308"/>
    """)

    # avatar-06: Rabbit Solver (berry rose + tall glossy bunny ears)
    av["avatar-06"] = avatar_shell("06", "#EC4899", "#BE185D", """
      <ellipse cx="47" cy="36" rx="11" ry="26" transform="rotate(-10 47 36)" fill="#FFFFFF"/>
      <ellipse cx="47" cy="37" rx="5.5" ry="17" transform="rotate(-10 47 37)" fill="#FBCFE8"/>
      <ellipse cx="81" cy="36" rx="11" ry="26" transform="rotate(10 81 36)" fill="#FFFFFF"/>
      <ellipse cx="81" cy="37" rx="5.5" ry="17" transform="rotate(10 81 37)" fill="#FBCFE8"/>
      <ellipse cx="64" cy="77" rx="36" ry="30" fill="#FFFFFF"/>
      <circle cx="49" cy="73" r="5.5" fill="#0F172A"/><circle cx="47" cy="71" r="2" fill="#FFFFFF"/>
      <circle cx="79" cy="73" r="5.5" fill="#0F172A"/><circle cx="77" cy="71" r="2" fill="#FFFFFF"/>
      <ellipse cx="38" cy="82" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.8"/>
      <ellipse cx="90" cy="82" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.8"/>
      <polygon points="59,81 69,81 64,86" fill="#F43F5E"/>
      <path d="M56,90 Q64,96 72,90" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round"/>
    """)

    # avatar-07: Penguin Ace (bright sky cyan + red pilot scarf)
    av["avatar-07"] = avatar_shell("07", "#0EA5E9", "#0369A1", """
      <ellipse cx="64" cy="66" rx="36" ry="38" fill="#1E293B"/>
      <!-- White Face Heart Mask -->
      <circle cx="51" cy="64" r="19" fill="#FFFFFF"/>
      <circle cx="77" cy="64" r="19" fill="#FFFFFF"/>
      <ellipse cx="64" cy="79" rx="28" ry="22" fill="#FFFFFF"/>
      <circle cx="49" cy="63" r="5.5" fill="#0F172A"/><circle cx="47" cy="61" r="2" fill="#FFFFFF"/>
      <circle cx="79" cy="63" r="5.5" fill="#0F172A"/><circle cx="77" cy="61" r="2" fill="#FFFFFF"/>
      <ellipse cx="38" cy="73" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.75"/>
      <ellipse cx="90" cy="73" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.75"/>
      <!-- Sunny Beak -->
      <ellipse cx="64" cy="73" rx="10" ry="6.5" fill="#FACC15"/>
      <path d="M55,73 Q64,79 73,73" fill="none" stroke="#D97706" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Red Pilot Scarf -->
      <rect x="34" y="92" width="60" height="13" rx="6.5" fill="#EF4444"/>
      <rect x="42" y="97" width="14" height="15" rx="5" fill="#DC2626"/>
    """)

    # avatar-08: Red Panda (warm crimson-gold + cream brows & dark bandit cheeks)
    av["avatar-08"] = avatar_shell("08", "#F43F5E", "#BE123C", """
      <circle cx="34" cy="40" r="14" fill="#FFFFFF"/><circle cx="34" cy="40" r="9" fill="#C2410C"/>
      <circle cx="94" cy="40" r="14" fill="#FFFFFF"/><circle cx="94" cy="40" r="9" fill="#C2410C"/>
      <ellipse cx="64" cy="72" rx="38" ry="32" fill="#EA580C"/>
      <!-- White cheeks + Dark bandit tear stripes -->
      <path d="M27,76 Q44,68 64,82 Q84,68 101,76 Q96,104 64,104 Q32,104 27,76 Z" fill="#FFFFFF"/>
      <ellipse cx="48" cy="80" rx="8" ry="11" fill="#7C2D12" opacity="0.85"/>
      <ellipse cx="80" cy="80" rx="8" ry="11" fill="#7C2D12" opacity="0.85"/>
      <!-- Cream Eyebrows -->
      <ellipse cx="48" cy="57" rx="6" ry="3.5" fill="#FFF7ED"/>
      <ellipse cx="80" cy="57" rx="6" ry="3.5" fill="#FFF7ED"/>
      <circle cx="48" cy="68" r="5.5" fill="#0F172A"/><circle cx="46" cy="66" r="2" fill="#FFFFFF"/>
      <circle cx="80" cy="68" r="5.5" fill="#0F172A"/><circle cx="78" cy="66" r="2" fill="#FFFFFF"/>
      <ellipse cx="64" cy="80" rx="6" ry="4.5" fill="#0F172A"/>
      <path d="M57,89 Q64,95 71,89" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round"/>
    """)

    # avatar-09: Zen Frog (fresh mint + twin dome eyes + centered crown leaf)
    av["avatar-09"] = avatar_shell("09", "#14B8A6", "#0D9488", """
      <!-- Twin Froggy Eye Domes -->
      <circle cx="40" cy="46" r="17" fill="#4ADE80"/>
      <circle cx="88" cy="46" r="17" fill="#4ADE80"/>
      <ellipse cx="64" cy="76" rx="40" ry="30" fill="#4ADE80"/>
      <ellipse cx="64" cy="88" rx="30" ry="15" fill="#DCFCE7"/>
      <circle cx="40" cy="46" r="10.5" fill="#FFFFFF"/><circle cx="40" cy="46" r="5.5" fill="#0F172A"/><circle cx="38" cy="44" r="2" fill="#FFFFFF"/>
      <circle cx="88" cy="46" r="10.5" fill="#FFFFFF"/><circle cx="88" cy="46" r="5.5" fill="#0F172A"/><circle cx="86" cy="44" r="2" fill="#FFFFFF"/>
      <ellipse cx="34" cy="77" rx="7" ry="4" fill="#FDA4AF" opacity="0.75"/>
      <ellipse cx="94" cy="77" rx="7" ry="4" fill="#FDA4AF" opacity="0.75"/>
      <path d="M46,79 Q64,91 82,79" fill="none" stroke="#065F46" stroke-width="3.8" stroke-linecap="round"/>
      <!-- Centered Little Zen Leaf -->
      <path d="M64,48 Q64,30 74,34 Q72,46 64,48 Z" fill="#15803D"/>
      <path d="M64,48 Q56,36 52,40 Q56,48 64,48 Z" fill="#16A34A"/>
    """)

    # avatar-10: Otter Builder (ocean blue + cute yellow builder hard-hat!)
    av["avatar-10"] = avatar_shell("10", "#0284C7", "#1E40AF", """
      <circle cx="30" cy="64" r="11" fill="#78350F"/>
      <circle cx="98" cy="64" r="11" fill="#78350F"/>
      <ellipse cx="64" cy="75" rx="36" ry="30" fill="#92400E"/>
      <ellipse cx="64" cy="82" rx="26" ry="19" fill="#FDE68A"/>
      <!-- Yellow Hard Hat -->
      <path d="M30,54 C30,30 98,30 98,54 Z" fill="#FACC15"/>
      <rect x="24" y="51" width="80" height="9" rx="4.5" fill="#EAB308"/>
      <rect x="59" y="34" width="10" height="17" rx="4" fill="#FEF08A"/>
      <circle cx="48" cy="72" r="5.2" fill="#0F172A"/><circle cx="46.5" cy="70" r="1.8" fill="#FFFFFF"/>
      <circle cx="80" cy="72" r="5.2" fill="#0F172A"/><circle cx="78.5" cy="70" r="1.8" fill="#FFFFFF"/>
      <ellipse cx="64" cy="80" rx="7" ry="4.8" fill="#451A03"/>
      <path d="M56,89 Q64,95 72,89" fill="none" stroke="#451A03" stroke-width="3" stroke-linecap="round"/>
      <line x1="25" y1="81" x2="39" y2="83" stroke="#78350F" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="103" y1="81" x2="89" y2="83" stroke="#78350F" stroke-width="2.4" stroke-linecap="round"/>
    """)

    # avatar-11: Stag Scout (emerald forest + golden branching antlers!)
    av["avatar-11"] = avatar_shell("11", "#059669", "#065F46", """
      <!-- Golden Branching Antlers -->
      <path d="M46,48 L36,20 M39,34 L25,28 M42,26 L52,18" fill="none" stroke="#FACC15" stroke-width="6" stroke-linecap="round"/>
      <path d="M82,48 L92,20 M89,34 L103,28 M86,26 L76,18" fill="none" stroke="#FACC15" stroke-width="6" stroke-linecap="round"/>
      <!-- Deer Ears -->
      <ellipse cx="29" cy="60" rx="13" ry="7" transform="rotate(-18 29 60)" fill="#B45309"/>
      <ellipse cx="99" cy="60" rx="13" ry="7" transform="rotate(18 99 60)" fill="#B45309"/>
      <!-- Face -->
      <ellipse cx="64" cy="76" rx="32" ry="30" fill="#B45309"/>
      <ellipse cx="64" cy="87" rx="18" ry="14" fill="#FEF3C7"/>
      <circle cx="50" cy="71" r="5.2" fill="#0F172A"/><circle cx="48.5" cy="69" r="1.8" fill="#FFFFFF"/>
      <circle cx="78" cy="71" r="5.2" fill="#0F172A"/><circle cx="76.5" cy="69" r="1.8" fill="#FFFFFF"/>
      <ellipse cx="64" cy="83" rx="6.5" ry="4.5" fill="#0F172A"/>
      <path d="M58,92 Q64,97 70,92" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round"/>
    """)

    # avatar-12: Chill Capybara (sunlit tangerine + zen closed eyes + tiny yuzu citrus on head!)
    av["avatar-12"] = avatar_shell("12", "#F59E0B", "#EA580C", """
      <circle cx="34" cy="48" r="10" fill="#78350F"/>
      <circle cx="94" cy="48" r="10" fill="#78350F"/>
      <rect x="26" y="44" width="76" height="62" rx="30" fill="#B45309"/>
      <ellipse cx="64" cy="84" rx="28" ry="20" fill="#D97706"/>
      <!-- Cute Tiny Yuzu Citrus Perched on Top! -->
      <circle cx="64" cy="34" r="13" fill="#FACC15"/>
      <circle cx="60" cy="30" r="3.5" fill="#FEF9C3" opacity="0.75"/>
      <path d="M64,21 Q72,14 75,22 Q69,25 64,21 Z" fill="#16A34A"/>
      <!-- Zen Chill Closed Happy Eyes -->
      <path d="M40,68 Q47,63 54,68" fill="none" stroke="#0F172A" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M74,68 Q81,63 88,68" fill="none" stroke="#0F172A" stroke-width="3.8" stroke-linecap="round"/>
      <ellipse cx="36" cy="77" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
      <ellipse cx="92" cy="77" rx="5.5" ry="3" fill="#FDA4AF" opacity="0.65"/>
      <!-- Broad Capybara Snout -->
      <ellipse cx="57" cy="79" rx="3" ry="2" fill="#451A03"/>
      <ellipse cx="71" cy="79" rx="3" ry="2" fill="#451A03"/>
      <path d="M56,88 Q64,93 72,88" fill="none" stroke="#451A03" stroke-width="3" stroke-linecap="round"/>
    """)

    return av


def build_illustrations() -> dict[str, tuple[str, int, int]]:
    illus: dict[str, tuple[str, int, int]] = {}

    # 1. hero-diorama.webp (640x380) — Multi-Game Tabletop Cluster
    illus["hero-diorama"] = ("""
    <svg viewBox="0 0 360 214" width="720" height="428" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hd_bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1E40AF"/><stop offset="100%" stop-color="#172554"/></linearGradient>
        <linearGradient id="hd_gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FEF08A"/><stop offset="100%" stop-color="#EAB308"/></linearGradient>
        <filter id="hd_sh" x="-22%" y="-22%" width="144%" height="144%"><feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#0B1437" flood-opacity="0.38"/></filter>
      </defs>
      <rect width="360" height="214" fill="url(#hd_bg)"/>
      <circle cx="295" cy="34" r="115" fill="#60A5FA" opacity="0.18"/>
      <circle cx="64" cy="192" r="95" fill="#FACC15" opacity="0.14"/>
      <!-- Floating Sudoku 3x3 Tile -->
      <g transform="translate(24, 24) rotate(-8)" filter="url(#hd_sh)">
        <rect width="78" height="78" rx="16" fill="#FFFFFF"/>
        <g font-family="Outfit, sans-serif" font-weight="800" font-size="12" text-anchor="middle">
          <rect x="7" y="7" width="19" height="19" rx="5" fill="#E0E7FF"/><text x="16.5" y="21" fill="#312E81">8</text>
          <rect x="29.5" y="7" width="19" height="19" rx="5" fill="#6366F1"/><text x="39" y="21" fill="#FFF">1</text>
          <rect x="52" y="7" width="19" height="19" rx="5" fill="#E0E7FF"/><text x="61.5" y="21" fill="#312E81">6</text>
          <rect x="7" y="29.5" width="19" height="19" rx="5" fill="#E0E7FF"/><text x="16.5" y="43.5" fill="#312E81">3</text>
          <rect x="29.5" y="29.5" width="19" height="19" rx="5" fill="#FACC15"/><text x="39" y="43.5" fill="#0F172A">5</text>
          <rect x="52" y="29.5" width="19" height="19" rx="5" fill="#E0E7FF"/><text x="61.5" y="43.5" fill="#312E81">7</text>
          <rect x="7" y="52" width="19" height="19" rx="5" fill="#34D399"/><text x="16.5" y="66" fill="#064E3B">4</text>
          <rect x="29.5" y="52" width="19" height="19" rx="5" fill="#E0E7FF"/><text x="39" y="66" fill="#312E81">9</text>
          <rect x="52" y="52" width="19" height="19" rx="5" fill="#E0E7FF"/><text x="61.5" y="66" fill="#312E81">2</text>
        </g>
      </g>
      <!-- Fanned UNO Cards -->
      <g transform="translate(212, 26)" filter="url(#hd_sh)">
        <g transform="rotate(-12 40 60)">
          <rect x="8" y="14" width="60" height="90" rx="11" fill="#EF4444" stroke="#FFF" stroke-width="4"/>
          <ellipse cx="38" cy="59" rx="19" ry="29" transform="rotate(20 38 59)" fill="#FFF"/>
          <text x="38" y="68" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="26" fill="#EF4444">7</text>
        </g>
        <g transform="translate(36, 12) rotate(12 40 60)">
          <rect x="8" y="14" width="60" height="90" rx="11" fill="#10B981" stroke="#FFF" stroke-width="4"/>
          <ellipse cx="38" cy="59" rx="19" ry="29" transform="rotate(20 38 59)" fill="#FFF"/>
          <text x="38" y="67" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="22" fill="#059669">+2</text>
        </g>
      </g>
      <!-- Center Glossy Chess Plinth & King -->
      <g transform="translate(106, 50)" filter="url(#hd_sh)">
        <path d="M12,116 L76,144 L140,116 L140,130 L76,158 L12,130 Z" fill="#1E3A8A"/>
        <polygon points="76,88 140,116 76,144 12,116" fill="#EFF6FF"/>
        <polygon points="76,88 108,102 76,116 44,102" fill="#60A5FA"/>
        <polygon points="76,116 108,130 76,144 44,130" fill="#60A5FA"/>
        <ellipse cx="76" cy="112" rx="26" ry="10" fill="#1E3A8A" opacity="0.22"/>
        <ellipse cx="76" cy="106" rx="22" ry="9" fill="#E2E8F0"/>
        <ellipse cx="76" cy="102" rx="22" ry="8" fill="#FFFFFF"/>
        <path d="M58,100 L64,52 L54,36 L98,36 L88,52 L94,100 Z" fill="#FFFFFF"/>
        <path d="M76,36 L98,36 L88,52 L94,100 L76,100 Z" fill="#DBEAFE" opacity="0.65"/>
        <rect x="61" y="48" width="30" height="7" rx="3.5" fill="url(#hd_gold)"/>
        <rect x="72" y="14" width="8" height="22" rx="4" fill="url(#hd_gold)"/>
        <rect x="65" y="20" width="22" height="8" rx="4" fill="url(#hd_gold)"/>
      </g>
      <!-- 3D Ludo Die -->
      <g transform="translate(36, 132) rotate(12)" filter="url(#hd_sh)">
        <rect width="48" height="48" rx="12" fill="#FFFFFF"/>
        <circle cx="15" cy="15" r="4" fill="#EF4444"/><circle cx="33" cy="15" r="4" fill="#EF4444"/>
        <circle cx="24" cy="24" r="4" fill="#2563EB"/>
        <circle cx="15" cy="33" r="4" fill="#10B981"/><circle cx="33" cy="33" r="4" fill="#10B981"/>
      </g>
      <!-- Subtle Sparkle Stars -->
      <polygon points="150,24 153,31 160,34 153,37 150,44 147,37 140,34 147,31" fill="#FACC15"/>
      <polygon points="326,158 328,163 333,165 328,167 326,172 324,167 319,165 324,163" fill="#34D399"/>
    </svg>
    """, 640, 380)

    # 2. victory.webp (256x256) — Gleaming 3D Trophy Cup
    illus["victory"] = ("""
    <svg viewBox="0 0 160 160" width="512" height="512" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="v_bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2563EB"/><stop offset="100%" stop-color="#1E3A8A"/></linearGradient>
        <linearGradient id="v_gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FEF08A"/><stop offset="55%" stop-color="#FACC15"/><stop offset="100%" stop-color="#CA8A04"/></linearGradient>
        <filter id="v_sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="#0B132B" flood-opacity="0.3"/></filter>
      </defs>
      <rect width="160" height="160" rx="34" fill="url(#v_bg)"/>
      <circle cx="128" cy="28" r="46" fill="#FFFFFF" opacity="0.14"/>
      <g filter="url(#v_sh)">
        <!-- Handles -->
        <path d="M46,48 C24,48 24,84 48,86" fill="none" stroke="#FACC15" stroke-width="9" stroke-linecap="round"/>
        <path d="M114,48 C136,48 136,84 112,86" fill="none" stroke="#EAB308" stroke-width="9" stroke-linecap="round"/>
        <!-- Cup Body -->
        <path d="M44,36 L116,36 L110,80 C108,100 94,110 80,110 C66,110 52,100 50,80 Z" fill="url(#v_gold)"/>
        <rect x="40" y="30" width="80" height="12" rx="6" fill="#FEF08A"/>
        <!-- Stem & Base -->
        <rect x="72" y="106" width="16" height="22" rx="4" fill="#CA8A04"/>
        <rect x="52" y="124" width="56" height="16" rx="7" fill="#0F172A"/>
        <rect x="62" y="129" width="36" height="6" rx="3" fill="#FACC15"/>
        <!-- Center Star Emblem -->
        <polygon points="80,53 84,65 96,69 84,73 80,85 76,73 64,69 76,65" fill="#FFFFFF"/>
        <!-- Confetti Sparks -->
        <polygon points="28,32 30,38 36,40 30,42 28,48 26,42 20,40 26,38" fill="#34D399"/>
        <polygon points="134,36 136,41 141,43 136,45 134,50 132,45 127,43 132,41" fill="#FB7185"/>
        <circle cx="132" cy="112" r="5" fill="#FACC15"/>
      </g>
    </svg>
    """, 256, 256)

    # 3. empty-table.webp (480x320) — Clean Tabletop Pad with 3D Die & Magnifier
    illus["empty-table"] = ("""
    <svg viewBox="0 0 240 160" width="960" height="640" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="e_bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#DBEAFE"/><stop offset="100%" stop-color="#EEF2FF"/></linearGradient>
        <filter id="e_sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="4" flood-color="#1E3A8A" flood-opacity="0.18"/></filter>
      </defs>
      <rect width="240" height="160" rx="22" fill="url(#e_bg)"/>
      <g filter="url(#e_sh)">
        <!-- Isometric Tabletop Pad -->
        <path d="M40,104 L120,136 L200,104 L200,116 L120,148 L40,116 Z" fill="#93C5FD"/>
        <polygon points="120,72 200,104 120,136 40,104" fill="#FFFFFF"/>
        <!-- Tilted 3D Die -->
        <g transform="translate(68, 56) rotate(-14 22 22)">
          <rect y="5" width="44" height="44" rx="11" fill="#1D4ED8"/>
          <rect width="44" height="44" rx="11" fill="#2563EB"/>
          <circle cx="14" cy="14" r="3.6" fill="#FFF"/><circle cx="30" cy="30" r="3.6" fill="#FFF"/>
          <circle cx="22" cy="22" r="3.6" fill="#FACC15"/>
        </g>
        <!-- Magnifier -->
        <g transform="translate(124, 40)">
          <line x1="40" y1="40" x2="62" y2="62" stroke="#0F172A" stroke-width="10" stroke-linecap="round"/>
          <line x1="40" y1="40" x2="62" y2="62" stroke="#FACC15" stroke-width="5.5" stroke-linecap="round"/>
          <circle cx="26" cy="26" r="23" fill="#EFF6FF" stroke="#FACC15" stroke-width="6"/>
          <text x="26" y="34" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="22" fill="#2563EB">?</text>
        </g>
      </g>
    </svg>
    """, 480, 320)

    return illus


def render_svg_to_webp(page, svg_markup: str, out_path: Path, out_w: int, out_h: int, quality: int = 90) -> int:
    html = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@700;800&display=swap" rel="stylesheet" />
<style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{ width: {out_w}px; height: {out_h}px; overflow: hidden; background: transparent; }}
  svg {{ width: {out_w}px; height: {out_h}px; display: block; }}
</style>
</head>
<body>{svg_markup}</body>
</html>"""
    page.set_viewport_size({"width": out_w, "height": out_h})
    page.set_content(html, wait_until="networkidle")
    page.evaluate("() => document.fonts.ready")
    png_bytes = page.screenshot(type="png", omit_background=True)
    img = Image.open(io.BytesIO(png_bytes)).convert("RGBA")
    if img.size != (out_w, out_h):
        img = img.resize((out_w, out_h), Image.Resampling.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, format="WEBP", quality=quality, method=6)
    return out_path.stat().st_size


def main():
    GAMES_DIR.mkdir(parents=True, exist_ok=True)
    AVATARS_DIR.mkdir(parents=True, exist_ok=True)
    ILLUS_DIR.mkdir(parents=True, exist_ok=True)

    game_covers = build_game_covers()
    avatars = build_avatars()
    illustrations = build_illustrations()

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True)
        # 2x HiDPI supersampling -> Lanczos downsample to crisp target dimensions!
        context = browser.new_context(device_scale_factor=2)
        page = context.new_page()

        print(f"Rendering {len(game_covers)} game covers (640x360 WebP)...")
        for gid, svg in game_covers.items():
            sz = render_svg_to_webp(page, svg, GAMES_DIR / f"{gid}.webp", 640, 360, quality=90)
            print(f"  games/{gid}.webp -> {sz / 1024:.1f} KB")

        print(f"Rendering {len(avatars)} mascot avatars (256x256 WebP)...")
        for aid, svg in avatars.items():
            sz = render_svg_to_webp(page, svg, AVATARS_DIR / f"{aid}.webp", 256, 256, quality=90)
            print(f"  avatars/{aid}.webp -> {sz / 1024:.1f} KB")

        print(f"Rendering {len(illustrations)} studio illustrations...")
        for name, (svg, w, h) in illustrations.items():
            sz = render_svg_to_webp(page, svg, ILLUS_DIR / f"{name}.webp", w, h, quality=90)
            print(f"  illustrations/{name}.webp -> {sz / 1024:.1f} KB")

        browser.close()

    print("ALL 36 STUDIO 3D WEBP ASSETS GENERATED!")


if __name__ == "__main__":
    main()
