import { useMemo, useState } from 'react';
import { GAMES } from '../games/registry';
import { getDailyState } from '../sdk/dailyQuests';
import { publicAssetUrl } from '../sdk/assetUrl';
import {
  getBestScoreForGame,
  getGlobalMuted,
  setGlobalMuted,
  type GameRegistryEntry,
} from '../sdk/gameSdk';

const LAST_PLAYED_KEY = 'pocketgames.shell.lastPlayed';

function readLastPlayedSlug(): string | null {
  try {
    const s = window.localStorage.getItem(LAST_PLAYED_KEY);
    if (s && GAMES.some((g) => g.slug === s)) return s;
  } catch {
    // ignore
  }
  return null;
}

function writeLastPlayedSlug(slug: string): void {
  try {
    window.localStorage.setItem(LAST_PLAYED_KEY, slug);
  } catch {
    // ignore
  }
}

interface WebsiteHomeViewProps {
  onSelectGame: (slug: string) => void;
}

function GameCardArtwork({ game }: { game: GameRegistryEntry }) {
  // Showcase genuine Blender 5.3 Cycles 3D studio artwork for 3D-upgraded games!
  if (game.slug === 'parking-jam') {
    return (
      <div
        className="pg-card-art"
        style={{
          background: 'linear-gradient(180deg, #38bdf8 0%, #7dd3fc 52%, #34d399 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <img
          src={publicAssetUrl('models/parking-jam/hero.png')}
          alt=""
          style={{ height: '108%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.3))' }}
        />
      </div>
    );
  }
  if (game.slug === 'stack-tower') {
    return (
      <div
        className="pg-card-art"
        style={{
          background: 'linear-gradient(180deg, #38bdf8 0%, #818cf8 55%, #f472b6 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <img
          src={publicAssetUrl('models/stack-tower/hero.png')}
          alt=""
          style={{ height: '104%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.28))' }}
        />
      </div>
    );
  }
  if (game.slug === 'brick-breaker') {
    return (
      <div
        className="pg-card-art"
        style={{
          background: `url('${publicAssetUrl('models/brick-breaker/bg_neon.jpg')}') center/cover`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <img
          src={publicAssetUrl('models/brick-breaker/hero.png')}
          alt=""
          style={{ height: '104%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.5))' }}
        />
      </div>
    );
  }
  if (game.slug === 'critter-crush') {
    return (
      <div
        className="pg-card-art"
        style={{
          background: `url('${publicAssetUrl('models/critter-crush/bg_farm.jpg')}') center/cover`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          padding: '0 12px',
          overflow: 'hidden',
        }}
      >
        {['fox', 'bunny', 'chick', 'frog', 'piggy'].map((name, i) => (
          <img
            key={name}
            src={publicAssetUrl(`models/critter-crush/critters/${name}.png`)}
            alt=""
            style={{
              width: i === 2 ? 54 : 44,
              height: i === 2 ? 54 : 44,
              objectFit: 'contain',
              transform: `translateY(${i % 2 === 0 ? -4 : 5}px)`,
              filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.34))',
            }}
          />
        ))}
      </div>
    );
  }
  if (game.slug === 'fruit-merge') {
    return (
      <div
        className="pg-card-art"
        style={{
          background: `url('${publicAssetUrl('models/fruit-merge/bg.jpg')}') center/cover`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          padding: '0 10px',
          overflow: 'hidden',
        }}
      >
        {[1, 3, 7, 9, 2].map((id, i) => (
          <img
            key={id}
            src={publicAssetUrl(`models/fruit-merge/fruits/${id}.png`)}
            alt=""
            style={{
              width: i === 2 ? 56 : 44,
              height: i === 2 ? 56 : 44,
              objectFit: 'contain',
              transform: `translateY(${i % 2 === 0 ? 4 : -4}px)`,
              filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.32))',
            }}
          />
        ))}
      </div>
    );
  }
  if (game.slug === 'tile-match') {
    return (
      <div
        className="pg-card-art"
        style={{
          background: `url('${publicAssetUrl('models/critter-crush/bg_farm.jpg')}') center/cover`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          overflow: 'hidden',
        }}
      >
        {[0, 8, 11].map((id, i) => (
          <div
            key={id}
            style={{
              width: 58,
              height: 66,
              borderRadius: 14,
              background: 'linear-gradient(180deg, #ffffff 0%, #f1e5cd 100%)',
              boxShadow: '0 6px 0 #9e8868, 0 12px 18px rgba(0,0,0,0.3)',
              display: 'grid',
              placeItems: 'center',
              transform: `translateY(${i === 1 ? -5 : 4}px)`,
            }}
          >
            <img
              src={publicAssetUrl(`models/tile-match/icons/${id}.png`)}
              alt=""
              style={{ width: 46, height: 46, objectFit: 'contain', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.22))' }}
            />
          </div>
        ))}
      </div>
    );
  }
  if (game.slug === 'water-sort') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="ws-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="55%" stopColor="#fce7f3" />
            <stop offset="100%" stopColor="#fef9c3" />
          </linearGradient>
        </defs>
        <rect width="240" height="128" rx="0" fill="url(#ws-bg)" />
        {/* Rainbow arc */}
        <path
          d="M 28 106 A 92 78 0 0 1 212 106"
          fill="none"
          stroke="rgba(244,114,182,0.35)"
          strokeWidth="12"
        />
        <path
          d="M 40 106 A 80 66 0 0 1 200 106"
          fill="none"
          stroke="rgba(56,189,248,0.35)"
          strokeWidth="12"
        />
        {/* Tube 1 */}
        <rect x="52" y="24" width="32" height="82" rx="16" fill="rgba(255,255,255,0.55)" stroke="#64748b" strokeWidth="2.5" />
        <rect x="56" y="76" width="24" height="26" rx="10" fill="#38bdf8" />
        <rect x="56" y="56" width="24" height="22" fill="#f43f5e" />
        <rect x="56" y="38" width="24" height="20" fill="#fbbf24" />
        <rect x="49" y="21" width="38" height="6" rx="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
        {/* Tube 2 (lifted) */}
        <rect x="104" y="14" width="32" height="82" rx="16" fill="rgba(255,255,255,0.65)" stroke="#0284c7" strokeWidth="2.8" />
        <rect x="108" y="66" width="24" height="26" rx="10" fill="#a855f7" />
        <rect x="108" y="46" width="24" height="22" fill="#38bdf8" />
        <rect x="108" y="28" width="24" height="20" fill="#38bdf8" />
        <rect x="101" y="11" width="38" height="6" rx="3" fill="#7dd3fc" stroke="#0284c7" strokeWidth="1.5" />
        {/* Tube 3 */}
        <rect x="156" y="24" width="32" height="82" rx="16" fill="rgba(255,255,255,0.55)" stroke="#64748b" strokeWidth="2.5" />
        <rect x="160" y="76" width="24" height="26" rx="10" fill="#22c55e" />
        <rect x="160" y="56" width="24" height="22" fill="#22c55e" />
        <rect x="153" y="21" width="38" height="6" rx="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
      </svg>
    );
  }

  if (game.slug === 'tile-match') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="tm-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="55%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#fce7f3" />
          </linearGradient>
        </defs>
        <rect width="240" height="128" rx="0" fill="url(#tm-bg)" />
        <rect x="44" y="28" width="44" height="50" rx="11" fill="#cbd5e1" />
        <rect x="44" y="22" width="44" height="50" rx="11" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="66" cy="47" r="11" fill="#fb7185" />
        <rect x="152" y="28" width="44" height="50" rx="11" fill="#cbd5e1" />
        <rect x="152" y="22" width="44" height="50" rx="11" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
        <polygon points="174,35 185,56 163,56" fill="#38bdf8" />
        <rect x="76" y="42" width="48" height="54" rx="12" fill="#d97706" />
        <rect x="76" y="36" width="48" height="54" rx="12" fill="#fffbeb" stroke="#f59e0b" strokeWidth="2.5" />
        <circle cx="100" cy="63" r="12" fill="#f59e0b" />
        <circle cx="96" cy="59" r="3.5" fill="#fef3c7" />
        <rect x="116" y="34" width="48" height="54" rx="12" fill="#16a34a" />
        <rect x="116" y="28" width="48" height="54" rx="12" fill="#ffffff" stroke="#22c55e" strokeWidth="2.5" />
        <circle cx="140" cy="55" r="12" fill="#22c55e" />
        <path d="M135 55l4 4 7-8" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    );
  }

  if (game.slug === 'fruit-merge') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="fm-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff5d6" />
            <stop offset="55%" stopColor="#ffd8a8" />
            <stop offset="100%" stopColor="#ffc2b4" />
          </linearGradient>
        </defs>
        <rect width="240" height="128" rx="0" fill="url(#fm-bg)" />
        <rect x="52" y="16" width="136" height="98" rx="16" fill="rgba(255,255,255,0.52)" stroke="#ffffff" strokeWidth="3" />
        <circle cx="116" cy="78" r="30" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
        <circle cx="108" cy="75" r="2.5" fill="#1e293b" />
        <circle cx="124" cy="75" r="2.5" fill="#1e293b" />
        <path d="M112 82c2 2.5 6 2.5 8 0" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <circle cx="158" cy="88" r="19" fill="#ff9f1c" stroke="#ea580c" strokeWidth="2" />
        <circle cx="153" cy="86" r="2" fill="#1e293b" />
        <circle cx="163" cy="86" r="2" fill="#1e293b" />
        <circle cx="78" cy="90" r="17" fill="#a855f7" stroke="#7e22ce" strokeWidth="2" />
        <circle cx="74" cy="88" r="1.8" fill="#1e293b" />
        <circle cx="82" cy="88" r="1.8" fill="#1e293b" />
        <circle cx="120" cy="30" r="11" fill="#ff4d6d" stroke="#fff" strokeWidth="2" />
      </svg>
    );
  }

  if (game.slug === 'flow-connect') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="fc-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="55%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#090d1a" />
          </linearGradient>
        </defs>
        <rect width="240" height="128" rx="0" fill="url(#fc-bg)" />
        <g stroke="rgba(148,163,184,0.18)" strokeWidth="1.5">
          <line x1="60" y1="16" x2="60" y2="112" />
          <line x1="100" y1="16" x2="100" y2="112" />
          <line x1="140" y1="16" x2="140" y2="112" />
          <line x1="180" y1="16" x2="180" y2="112" />
          <line x1="36" y1="40" x2="204" y2="40" />
          <line x1="36" y1="64" x2="204" y2="64" />
          <line x1="36" y1="88" x2="204" y2="88" />
        </g>
        <path d="M56 32 H120 V96 H184" fill="none" stroke="#38bdf8" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M56 96 H88 V64 H184 V32" fill="none" stroke="#ff4d6d" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M148 32 V50" fill="none" stroke="#4ade80" strokeWidth="10" strokeLinecap="round" />
        <circle cx="56" cy="32" r="9" fill="#38bdf8" />
        <circle cx="184" cy="96" r="9" fill="#38bdf8" />
        <circle cx="56" cy="96" r="9" fill="#ff4d6d" />
        <circle cx="184" cy="32" r="9" fill="#ff4d6d" />
        <circle cx="148" cy="32" r="9" fill="#4ade80" />
      </svg>
    );
  }

  if (game.slug === 'critter-crush') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="cc-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#dff6ff" />
            <stop offset="52%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#fce7f3" />
          </linearGradient>
        </defs>
        <rect width="240" height="128" rx="0" fill="url(#cc-bg)" />
        {/* Cute Cat */}
        <polygon points="44,44 48,22 62,36" fill="#fb923c" />
        <polygon points="88,44 84,22 70,36" fill="#fb923c" />
        <circle cx="66" cy="56" r="24" fill="#fb923c" stroke="#fff" strokeWidth="2.5" />
        <circle cx="58" cy="53" r="3" fill="#1e293b" />
        <circle cx="74" cy="53" r="3" fill="#1e293b" />
        <circle cx="66" cy="59" r="2.5" fill="#f43f5e" />
        {/* Cute Sheep */}
        <circle cx="120" cy="48" r="14" fill="#fff" />
        <circle cx="136" cy="56" r="14" fill="#fff" />
        <circle cx="104" cy="56" r="14" fill="#fff" />
        <circle cx="120" cy="70" r="14" fill="#fff" />
        <circle cx="120" cy="58" r="17" fill="#fde68a" />
        <circle cx="114" cy="56" r="2.6" fill="#1e293b" />
        <circle cx="126" cy="56" r="2.6" fill="#1e293b" />
        {/* Cute Piggy */}
        <circle cx="156" cy="40" r="9" fill="#db2777" />
        <circle cx="192" cy="40" r="9" fill="#db2777" />
        <circle cx="174" cy="58" r="24" fill="#f9a8d4" stroke="#fff" strokeWidth="2.5" />
        <circle cx="166" cy="54" r="3" fill="#1e293b" />
        <circle cx="182" cy="54" r="3" fill="#1e293b" />
        <ellipse cx="174" cy="64" rx="8" ry="5" fill="#f472b6" />
        {/* Rainbow Star */}
        <polygon points="120,88 124,99 136,99 126,106 130,117 120,110 110,117 114,106 104,99 116,99" fill="#facc15" stroke="#fff" strokeWidth="2" />
      </svg>
    );
  }

  if (game.slug === 'bubble-pop') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="bp-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="52%" stopColor="#312e81" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
          <radialGradient id="bp-orb-r" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#ffe4ea" />
            <stop offset="32%" stopColor="#ff5d8f" />
            <stop offset="76%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#881337" />
          </radialGradient>
          <radialGradient id="bp-orb-b" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#e0f7ff" />
            <stop offset="32%" stopColor="#38bdf8" />
            <stop offset="76%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </radialGradient>
          <radialGradient id="bp-orb-y" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#fefce8" />
            <stop offset="32%" stopColor="#facc15" />
            <stop offset="76%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <radialGradient id="bp-orb-g" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="32%" stopColor="#4ade80" />
            <stop offset="76%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#14532d" />
          </radialGradient>
          <radialGradient id="bp-orb-p" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#fae8ff" />
            <stop offset="32%" stopColor="#d946ef" />
            <stop offset="76%" stopColor="#9333ea" />
            <stop offset="100%" stopColor="#4c1d95" />
          </radialGradient>
        </defs>
        <rect width="240" height="128" rx="0" fill="url(#bp-bg)" />
        <circle cx="52" cy="24" r="34" fill="rgba(56,189,248,0.12)" />
        <circle cx="192" cy="94" r="42" fill="rgba(236,72,153,0.14)" />
        {/* Drop shadows */}
        <circle cx="74" cy="37" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="112" cy="37" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="150" cy="37" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="93" cy="69" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="131" cy="69" r="18" fill="rgba(15,23,42,0.36)" />
        {/* 3D Glass Spheres */}
        <g>
          <circle cx="74" cy="34" r="18" fill="url(#bp-orb-r)" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <ellipse cx="68" cy="27" rx="6.2" ry="3.4" transform="rotate(-32 68 27)" fill="rgba(255,255,255,0.86)" />
          <circle cx="63" cy="33" r="1.8" fill="rgba(255,255,255,0.72)" />
          <path d="M68 47 A13 13 0 0 0 85 40" fill="none" stroke="rgba(255,205,220,0.55)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <g>
          <circle cx="112" cy="34" r="18" fill="url(#bp-orb-b)" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <ellipse cx="106" cy="27" rx="6.2" ry="3.4" transform="rotate(-32 106 27)" fill="rgba(255,255,255,0.86)" />
          <circle cx="101" cy="33" r="1.8" fill="rgba(255,255,255,0.72)" />
          <path d="M106 47 A13 13 0 0 0 123 40" fill="none" stroke="rgba(186,230,253,0.6)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <g>
          <circle cx="150" cy="34" r="18" fill="url(#bp-orb-y)" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <ellipse cx="144" cy="27" rx="6.2" ry="3.4" transform="rotate(-32 144 27)" fill="rgba(255,255,255,0.88)" />
          <circle cx="139" cy="33" r="1.8" fill="rgba(255,255,255,0.74)" />
          <path d="M144 47 A13 13 0 0 0 161 40" fill="none" stroke="rgba(254,240,138,0.6)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <g>
          <circle cx="93" cy="66" r="18" fill="url(#bp-orb-p)" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <ellipse cx="87" cy="59" rx="6.2" ry="3.4" transform="rotate(-32 87 59)" fill="rgba(255,255,255,0.86)" />
          <circle cx="82" cy="65" r="1.8" fill="rgba(255,255,255,0.72)" />
          <path d="M87 79 A13 13 0 0 0 104 72" fill="none" stroke="rgba(245,208,254,0.58)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <g>
          <circle cx="131" cy="66" r="18" fill="url(#bp-orb-g)" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <ellipse cx="125" cy="59" rx="6.2" ry="3.4" transform="rotate(-32 125 59)" fill="rgba(255,255,255,0.86)" />
          <circle cx="120" cy="65" r="1.8" fill="rgba(255,255,255,0.72)" />
          <path d="M125 79 A13 13 0 0 0 142 72" fill="none" stroke="rgba(187,247,208,0.58)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        {/* Pearl trajectory + 3D shooter */}
        <circle cx="136" cy="98" r="2.8" fill="#fff" opacity="0.9" />
        <circle cx="147" cy="89" r="2.5" fill="#fff" opacity="0.78" />
        <circle cx="158" cy="80" r="2.2" fill="#fff" opacity="0.64" />
        <circle cx="168" cy="66" r="15" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.8" strokeDasharray="4 3" />
        <ellipse cx="120" cy="122" rx="26" ry="8" fill="#334155" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        <circle cx="120" cy="110" r="14" fill="url(#bp-orb-r)" stroke="#fff" strokeWidth="2" />
        <ellipse cx="115" cy="105" rx="4.6" ry="2.4" transform="rotate(-32 115 105)" fill="rgba(255,255,255,0.88)" />
      </svg>
    );
  }
  if (game.slug === 'merge-2048') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="m2-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fff7ed" /><stop offset="100%" stopColor="#fbcfe8" /></linearGradient>
        </defs>
        <rect width="240" height="128" rx="0" fill="url(#m2-bg)" />
        <rect x="62" y="12" width="116" height="104" rx="16" fill="#c4a484" stroke="#fff" strokeWidth="2.5" />
        {/* 3D Glossy Candy-Gem 2048 Tiles */}
        <g><rect x="70" y="24" width="46" height="38" rx="9" fill="#9a3412" /><rect x="70" y="20" width="46" height="38" rx="9" fill="#fb923c" stroke="#fed7aa" /><rect x="75" y="23" width="36" height="8" rx="4" fill="rgba(255,255,255,0.42)" /><text x="93" y="44" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">128</text></g>
        <g><rect x="124" y="24" width="46" height="38" rx="9" fill="#881337" /><rect x="124" y="20" width="46" height="38" rx="9" fill="#f43f5e" stroke="#fda4af" /><rect x="129" y="23" width="36" height="8" rx="4" fill="rgba(255,255,255,0.42)" /><text x="147" y="44" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">512</text></g>
        <g><rect x="70" y="72" width="46" height="38" rx="9" fill="#0c4a6e" /><rect x="70" y="68" width="46" height="38" rx="9" fill="#38bdf8" stroke="#bae6fd" /><rect x="75" y="71" width="36" height="8" rx="4" fill="rgba(255,255,255,0.45)" /><text x="93" y="92" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="900">1024</text></g>
        <g><rect x="124" y="72" width="46" height="38" rx="9" fill="#78350f" /><rect x="124" y="68" width="46" height="38" rx="9" fill="#facc15" stroke="#fef9c3" /><rect x="129" y="71" width="36" height="8" rx="4" fill="rgba(255,255,255,0.52)" /><text x="147" y="92" textAnchor="middle" fill="#713f12" fontSize="13" fontWeight="900">2048</text></g>
      </svg>
    );
  }
  if (game.slug === 'brick-breaker') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="brk-bg" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor="#090d1e" />
            <stop offset="55%" stopColor="#161f42" />
            <stop offset="100%" stopColor="#0b1024" />
          </linearGradient>
          <radialGradient id="brk-ball" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#0284c7" />
          </radialGradient>
        </defs>
        <rect width="240" height="128" rx="0" fill="url(#brk-bg)" />
        {/* 3D Faceted Crystal Bricks */}
        {[
          { x: 28, y: 16, top: '#fda4af', mid: '#f43f5e', bot: '#9f1239', hp: '12' },
          { x: 94, y: 16, top: '#fde047', mid: '#eab308', bot: '#854d0e', hp: '18' },
          { x: 160, y: 16, top: '#7dd3fc', mid: '#0ea5e9', bot: '#075985', hp: '9' },
          { x: 61, y: 46, top: '#d8b4fe', mid: '#a855f7', bot: '#581c87', hp: '15' },
          { x: 127, y: 46, top: '#86efac', mid: '#22c55e', bot: '#14532d', hp: '7' },
        ].map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.y + 4} width="52" height="22" rx="6" fill={b.bot} />
            <rect x={b.x} y={b.y} width="52" height="21" rx="6" fill={b.mid} stroke={b.top} strokeWidth="1.2" />
            <rect x={b.x + 4} y={b.y + 2.5} width="44" height="5" rx="2.5" fill="rgba(255,255,255,0.38)" />
            <rect x={b.x + 15} y={b.y + 5} width="22" height="11" rx="5.5" fill="rgba(15,23,42,0.42)" />
            <text x={b.x + 26} y={b.y + 13.5} textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="900">{b.hp}</text>
          </g>
        ))}
        {/* Tapered Plasma Comet Trail & 3D Energy Balls */}
        <path d="M120 116 L154 74" stroke="rgba(56,189,248,0.32)" strokeWidth="10" strokeLinecap="round" />
        <path d="M128 106 L154 74" stroke="rgba(186,230,253,0.75)" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="154" cy="74" r="9.5" fill="rgba(56,189,248,0.28)" />
        <circle cx="154" cy="74" r="6.2" fill="url(#brk-ball)" />
        <circle cx="137" cy="95" r="5" fill="url(#brk-ball)" opacity="0.9" />
        {/* 3D Sci-Fi Turret Cannon */}
        <rect x="114" y="106" width="12" height="14" rx="4" transform="rotate(34 120 118)" fill="#64748b" stroke="#bae6fd" strokeWidth="1.2" />
        <ellipse cx="120" cy="121" rx="18" ry="7" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
        <circle cx="120" cy="119" r="5.5" fill="#38bdf8" />
      </svg>
    );
  }
  if (game.slug === 'stack-tower') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs><linearGradient id="st-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#93c5fd" /><stop offset="55%" stopColor="#fce7f3" /><stop offset="100%" stopColor="#fef08a" /></linearGradient></defs>
        <rect width="240" height="128" rx="0" fill="url(#st-bg)" />
        {/* True Isometric 3D Candy Tower */}
        <polygon points="120,104 176,80 176,98 120,122" fill="#0284c7" />
        <polygon points="120,104 64,80 64,98 120,122" fill="#38bdf8" />
        <polygon points="120,56 176,80 120,104 64,80" fill="#bae6fd" />
        <polygon points="120,84 166,64 166,80 120,100" fill="#9d174d" />
        <polygon points="120,84 74,64 74,80 120,100" fill="#ec4899" />
        <polygon points="120,44 166,64 120,84 74,64" fill="#fbcfe8" />
        <polygon points="120,64 156,48 156,63 120,79" fill="#6b21a8" />
        <polygon points="120,64 84,48 84,63 120,79" fill="#a855f7" />
        <polygon points="120,32 156,48 120,64 84,48" fill="#e9d5ff" />
        <polygon points="120,45 148,33 148,46 120,58" fill="#b45309" />
        <polygon points="120,45 92,33 92,46 120,58" fill="#facc15" />
        <polygon points="120,20 148,33 120,45 92,33" fill="#fef08a" />
      </svg>
    );
  }
  if (game.slug === 'parking-jam') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        {/* 3D Sidewalk Curb & Asphalt Lot */}
        <rect width="240" height="128" rx="0" fill="#64748b" />
        <rect x="12" y="10" width="214" height="108" rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="3" />
        {/* Parking Bay Lines */}
        <g stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" strokeDasharray="5 4">
          <line x1="82" y1="14" x2="82" y2="114" />
          <line x1="132" y1="14" x2="132" y2="114" />
          <line x1="182" y1="14" x2="182" y2="114" />
        </g>
        {/* EXIT road & boom gate */}
        <rect x="220" y="44" width="20" height="40" fill="#334155" />
        <path d="M225 58 L232 64 L225 70" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="223" y="40" width="5" height="10" rx="2" fill="#ef4444" stroke="#fff" strokeWidth="1" />

        {/* 3D Red Hero Sports Coupe (Horizontal) */}
        <g transform="translate(26, 47)">
          <rect x="2" y="6" width="76" height="30" rx="9" fill="rgba(15,23,42,0.45)" />
          <rect x="11" y="-2" width="12" height="5" rx="2" fill="#0f172a" />
          <rect x="53" y="-2" width="12" height="5" rx="2" fill="#0f172a" />
          <rect x="11" y="29" width="12" height="5" rx="2" fill="#0f172a" />
          <rect x="53" y="29" width="12" height="5" rx="2" fill="#0f172a" />
          <rect x="0" y="4" width="76" height="28" rx="9" fill="#9f1239" />
          <rect x="0" y="0" width="76" height="27" rx="9" fill="#f43f5e" stroke="#fda4af" strokeWidth="1" />
          <rect x="6" y="10" width="64" height="3" fill="rgba(255,255,255,0.85)" />
          <rect x="6" y="15" width="64" height="3" fill="rgba(255,255,255,0.85)" />
          <rect x="4" y="4" width="5" height="19" rx="2" fill="#881337" />
          <rect x="18" y="4" width="40" height="19" rx="6" fill="#0f172a" />
          <polygon points="48,5 56,7 56,20 48,22" fill="#38bdf8" opacity="0.45" />
          <rect x="23" y="5.5" width="24" height="16" rx="4" fill="#fb7185" />
          <text x="35" y="16.5" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="900">★</text>
          <rect x="73" y="4" width="3.5" height="5" rx="1.5" fill="#fef08a" />
          <rect x="73" y="18" width="3.5" height="5" rx="1.5" fill="#fef08a" />
        </g>

        {/* 3D Blue City Tour Bus (Vertical, 3-cell) */}
        <g transform="translate(114, 16)">
          <rect x="3" y="5" width="34" height="86" rx="8" fill="rgba(15,23,42,0.45)" />
          <rect x="-2" y="12" width="5" height="11" rx="2" fill="#0f172a" />
          <rect x="31" y="12" width="5" height="11" rx="2" fill="#0f172a" />
          <rect x="-2" y="63" width="5" height="11" rx="2" fill="#0f172a" />
          <rect x="31" y="63" width="5" height="11" rx="2" fill="#0f172a" />
          <rect x="0" y="4" width="34" height="84" rx="7" fill="#0369a1" />
          <rect x="0" y="0" width="34" height="82" rx="7" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1" />
          <rect x="4" y="4" width="26" height="11" rx="4" fill="#0f172a" />
          <rect x="6" y="5" width="22" height="3" rx="1.5" fill="#facc15" opacity="0.9" />
          {/* Segmented bus windows & rooftop AC units */}
          {[19, 33, 47, 61].map((wy) => (
            <g key={wy}>
              <rect x="2.5" y={wy} width="4" height="10" rx="1.5" fill="#0f172a" />
              <rect x="27.5" y={wy} width="4" height="10" rx="1.5" fill="#0f172a" />
            </g>
          ))}
          <rect x="7" y="17" width="20" height="58" rx="4" fill="#7dd3fc" opacity="0.55" />
          <rect x="10" y="23" width="14" height="16" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <rect x="10" y="47" width="14" height="16" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
        </g>

        {/* 3D Yellow NYC Taxi (Vertical, 2-cell) */}
        <g transform="translate(164, 42)">
          <rect x="3" y="5" width="32" height="62" rx="8" fill="rgba(15,23,42,0.45)" />
          <rect x="-2" y="9" width="5" height="10" rx="2" fill="#0f172a" />
          <rect x="29" y="9" width="5" height="10" rx="2" fill="#0f172a" />
          <rect x="-2" y="43" width="5" height="10" rx="2" fill="#0f172a" />
          <rect x="29" y="43" width="5" height="10" rx="2" fill="#0f172a" />
          <rect x="0" y="4" width="32" height="60" rx="8" fill="#b45309" />
          <rect x="0" y="0" width="32" height="58" rx="8" fill="#facc15" stroke="#fef08a" strokeWidth="1" />
          <rect x="5" y="13" width="22" height="34" rx="5" fill="#0f172a" />
          <rect x="7" y="21" width="18" height="20" rx="3.5" fill="#fde047" />
          <rect x="10" y="28" width="12" height="6" rx="2" fill="#1e293b" stroke="#fff" strokeWidth="0.8" />
        </g>
      </svg>
    );
  }
  if (game.slug === 'word-swipe') {
    return (
      <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
        <defs><linearGradient id="ws2-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#86efac" /><stop offset="55%" stopColor="#dcfce7" /><stop offset="100%" stopColor="#fef08a" /></linearGradient></defs>
        <rect width="240" height="128" rx="0" fill="url(#ws2-bg)" />
        <circle cx="120" cy="68" r="48" fill="rgba(15,23,42,0.14)" />
        <circle cx="120" cy="64" r="47" fill="rgba(255,255,255,0.94)" stroke="#fff" strokeWidth="3" />
        <polyline points="86,74 120,36 154,74" fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity="0.82" />
        <g><circle cx="120" cy="40" r="16" fill="#047857" /><circle cx="120" cy="36" r="16" fill="#10b981" stroke="#fff" strokeWidth="2" /><text x="120" y="41" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">W</text></g>
        <g><circle cx="154" cy="78" r="16" fill="#0369a1" /><circle cx="154" cy="74" r="16" fill="#0ea5e9" stroke="#fff" strokeWidth="2" /><text x="154" y="79" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">O</text></g>
        <g><circle cx="86" cy="78" r="16" fill="#b45309" /><circle cx="86" cy="74" r="16" fill="#f59e0b" stroke="#fff" strokeWidth="2" /><text x="86" y="79" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">R</text></g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 128" className="pg-card-art" aria-hidden="true">
      <defs>
        <linearGradient id="bb-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="55%" stopColor="#312e81" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="240" height="128" rx="0" fill="url(#bb-bg)" />
      {/* Mini 4x3 glossy block cluster */}
      <g transform="translate(56, 18)">
        <rect x="0" y="0" width="28" height="28" rx="7" fill="#f59e0b" />
        <rect x="4" y="4" width="20" height="5" rx="2.5" fill="rgba(255,255,255,0.38)" />
        <rect x="33" y="0" width="28" height="28" rx="7" fill="#f59e0b" />
        <rect x="37" y="4" width="20" height="5" rx="2.5" fill="rgba(255,255,255,0.38)" />
        <rect x="66" y="0" width="28" height="28" rx="7" fill="rgba(30,41,59,0.75)" stroke="rgba(148,163,184,0.22)" />
        <rect x="99" y="0" width="28" height="28" rx="7" fill="#38bdf8" />
        <rect x="103" y="4" width="20" height="5" rx="2.5" fill="rgba(255,255,255,0.38)" />

        <rect x="0" y="33" width="28" height="28" rx="7" fill="#f59e0b" />
        <rect x="33" y="33" width="28" height="28" rx="7" fill="#ec4899" />
        <rect x="66" y="33" width="28" height="28" rx="7" fill="#ec4899" />
        <rect x="99" y="33" width="28" height="28" rx="7" fill="#38bdf8" />

        <rect x="0" y="66" width="28" height="28" rx="7" fill="#22c55e" />
        <rect x="33" y="66" width="28" height="28" rx="7" fill="#22c55e" />
        <rect x="66" y="66" width="28" height="28" rx="7" fill="#a855f7" />
        <rect x="99" y="66" width="28" height="28" rx="7" fill="rgba(30,41,59,0.75)" stroke="rgba(148,163,184,0.22)" />
      </g>
    </svg>
  );
}

const GAME_HIGHLIGHTS: Record<string, string[]> = {
  'water-sort': ['Playful Themes', 'Hint & Undo', 'Mystery Levels'],
  'block-blast': ['5 Block Styles', 'Combo Streaks', 'Board Themes'],
  'tile-match': ['3D Layered Tiles', '7-Slot Tray', 'Zen Themes'],
  'fruit-merge': ['Kawaii Physics', '11 Fruit Tiers', 'Juicy Combos'],
  'flow-connect': ['Neon Pipes', '100% Solvable', 'Colorblind Assist'],
  'critter-crush': ['6 Animated Themes', 'Theme Sounds', 'Power-Up Combos'],
  'bubble-pop': ['Bank Shots', 'Fireball Booster', 'Avalanches'],
  'merge-2048': ['Smooth Swipes', 'Undo & Clear', '3 Themes'],
  'brick-breaker': ['Ball Streams', '+1 Orbs', 'Neon Waves'],
  'stack-tower': ['One-Tap Timing', 'Perfect Combos', '3D Slabs'],
  'parking-jam': ['Sliding Logic', 'Undo Moves', '3 Themes'],
  'word-swipe': ['Letter Wheel', 'Cozy Themes', 'Hints'],
};

export function WebsiteHomeView({ onSelectGame }: WebsiteHomeViewProps) {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [muted, setMuted] = useState<boolean>(() => getGlobalMuted());
  const [infoModal, setInfoModal] = useState<
    'none' | 'privacy' | 'terms' | 'contact' | 'about'
  >('none');

  const daily = useMemo(() => getDailyState(), []);
  const lastSlug = useMemo(() => readLastPlayedSlug(), []);
  const primaryGame =
    GAMES.find((g) => g.slug === lastSlug) ??
    GAMES.find((g) => g.slug === 'water-sort') ??
    GAMES[0];
  const dayPickIdx = new Date().getDate() % GAMES.length;
  const secondaryGame =
    GAMES[dayPickIdx]?.slug !== primaryGame.slug
      ? GAMES[dayPickIdx]
      : GAMES.find((g) => g.slug !== primaryGame.slug) ?? GAMES[1];

  const primaryBest = getBestScoreForGame(primaryGame.slug);
  const completedQuests = daily.quests.filter((q) => q.done).length;

  const launchGame = (slug: string) => {
    writeLastPlayedSlug(slug);
    onSelectGame(slug);
  };

  const genres = useMemo(() => {
    const unique = Array.from(new Set(GAMES.map((g) => g.genre)));
    return ['All', ...unique];
  }, []);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMES.filter((game) => {
      const matchesGenre =
        selectedGenre === 'All' || game.genre === selectedGenre;
      const matchesQuery =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.genre.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q);
      return matchesGenre && matchesQuery;
    });
  }, [query, selectedGenre]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setGlobalMuted(next);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="pg-site">
      {/* Sticky Website Navigation Bar */}
      <nav className="pg-navbar" aria-label="Main navigation">
        <div className="pg-navbar-inner">
          <a
            href="#top"
            className="pg-brand"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div className="pg-logo-badge" aria-hidden="true">
              <img src="/icons/icon-192.png" alt="" className="pg-logo-img" />
            </div>
            <div>
              <span className="pg-title">PocketGames</span>
              <span className="pg-subtitle">Instant Web Arcade</span>
            </div>
          </a>

          <div className="pg-nav-links">
            <button
              type="button"
              className="pg-nav-link"
              onClick={() => scrollToSection('pg-games')}
            >
              Games
            </button>
            <button
              type="button"
              className="pg-nav-link"
              onClick={() => scrollToSection('pg-features')}
            >
              Features
            </button>
            <button
              type="button"
              className="pg-nav-link"
              onClick={() => setInfoModal('privacy')}
            >
              Privacy
            </button>
          </div>

          <div className="pg-nav-actions">
            <button
              type="button"
              className="pg-icon-btn"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
            <button
              type="button"
              className="pg-nav-play-btn"
              onClick={() => launchGame(primaryGame.slug)}
            >
              {lastSlug ? 'Resume' : 'Play Now'}
            </button>
          </div>
        </div>
      </nav>

      <div id="top" className="pg-container">
        {/* Hero Banner */}
        <section className="pg-hero" aria-label="Welcome to PocketGames">
          <div className="pg-hero-copy">
            <div className="pg-hero-pill">
              ✨ Free • Instant Play • Works Offline
            </div>
            <h1 className="pg-hero-heading">
              Playful Puzzles,
              <br />
              <span>Ready in One Tap.</span>
            </h1>
            <p className="pg-hero-desc">
              Jump straight into colorful, relaxing browser games crafted for
              phones and desktops—with unlockable themes, crisp sound effects,
              and zero downloads or sign-ups.
            </p>
            <div className="pg-hero-ctas">
              <button
                type="button"
                className="pg-cta-primary"
                onClick={() => launchGame(primaryGame.slug)}
              >
                ▶ {lastSlug ? `Continue ${primaryGame.title}` : `Play ${primaryGame.title}`}
              </button>
              <button
                type="button"
                className="pg-cta-secondary"
                onClick={() => launchGame(secondaryGame.slug)}
              >
                ✨ Daily Pick: {secondaryGame.title}
              </button>
            </div>

            <div className="pg-hero-stats">
              <div className="pg-hero-stat">
                <strong>{GAMES.length}</strong>
                <span>Instant Games</span>
              </div>
              <div className="pg-hero-stat">
                <strong>🔥 {daily.streak}</strong>
                <span>Day Streak</span>
              </div>
              <div className="pg-hero-stat">
                <strong>
                  {primaryBest > 0
                    ? primaryGame.scoreUnit
                      ? `${primaryGame.scoreUnit} ${primaryBest}`
                      : primaryBest.toLocaleString()
                    : 'Ready'}
                </strong>
                <span>{primaryGame.title} Best</span>
              </div>
            </div>
          </div>

          <div className="pg-hero-visual" aria-hidden="true">
            <div className="pg-hero-preview-card">
              <img
                src="/icons/icon-512.png"
                alt=""
                className="pg-hero-logo-img"
              />
              <div className="pg-preview-caption">
                <strong>Pick a Game & Play</strong>
                <span>Progress saves automatically</span>
              </div>
            </div>
          </div>
        </section>

        {/* Daily Quests & Streak Strip */}
        <section className="pg-daily-strip" aria-label="Daily quests">
          <div className="pg-daily-head">
            <strong className="pg-daily-title">
              🎯 Daily Quests ({completedQuests}/{daily.quests.length})
            </strong>
            <span className="pg-streak-pill">🔥 {daily.streak} Day Streak</span>
          </div>
          <div className="pg-daily-quests">
            {daily.quests.map((q) => {
              const targetSlug = q.slug === 'any' ? secondaryGame.slug : q.slug;
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`pg-quest-chip ${q.done ? 'is-done' : ''}`}
                  onClick={() => launchGame(targetSlug)}
                >
                  <span>{q.done ? '✅' : '⭕'}</span>
                  <span>{q.title}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Games Catalog Section */}
        <section id="pg-games" className="pg-section" aria-label="Featured games">
          <div className="pg-section-head">
            <div>
              <h2 className="pg-section-title">Featured Games</h2>
              <p className="pg-section-sub">
                Handcrafted arcade & puzzle favorites for all ages
              </p>
            </div>

            <div className="pg-controls">
              <div className="pg-search-wrap">
                <input
                  type="search"
                  className="pg-search-input"
                  placeholder="Search games..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search games"
                />
                {query && (
                  <button
                    type="button"
                    className="pg-search-clear"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="pg-genre-pills" role="tablist" aria-label="Filter by genre">
                {genres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    role="tab"
                    aria-selected={selectedGenre === genre}
                    className={`pg-pill ${selectedGenre === genre ? 'is-active' : ''}`}
                    onClick={() => setSelectedGenre(genre)}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <main className="pg-grid" aria-label="Available games">
            {filteredGames.length === 0 ? (
              <div className="pg-empty-state">
                <p>No games match "{query}".</p>
                <button
                  type="button"
                  className="pg-btn pg-btn-secondary"
                  onClick={() => {
                    setQuery('');
                    setSelectedGenre('All');
                  }}
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredGames.map((game) => {
                const best = getBestScoreForGame(game.slug);
                const bestText =
                  best > 0
                    ? game.scoreUnit
                      ? `${game.scoreUnit} ${best}`
                      : best.toLocaleString()
                    : 'New';
                const tags = GAME_HIGHLIGHTS[game.slug] ?? [];

                return (
                  <article
                    key={game.slug}
                    className="pg-game-card"
                    style={{ '--game-accent': game.accent } as React.CSSProperties}
                  >
                    <div
                      className="pg-card-clickable"
                      onClick={() => launchGame(game.slug)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          launchGame(game.slug);
                        }
                      }}
                    >
                      <div className="pg-card-media">
                        <GameCardArtwork game={game} />
                      </div>

                      <div className="pg-card-body">
                        <div className="pg-card-top">
                          <h3 className="pg-card-title">{game.title}</h3>
                          <span className="pg-genre-tag">{game.genre}</span>
                        </div>
                        <p className="pg-card-desc">{game.description}</p>
                        {tags.length > 0 && (
                          <div className="pg-card-tags">
                            {tags.map((t) => (
                              <span key={t} className="pg-feature-tag">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pg-card-footer">
                        <span className="pg-best-badge">
                          {game.badgeLabel ?? 'Best'}: <strong>{bestText}</strong>
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {game.playStoreUrl && (
                            <a
                              href={game.playStoreUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="pg-store-btn"
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Get ${game.title} on Google Play`}
                            >
                              <svg
                                className="pg-store-icon"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                aria-hidden="true"
                              >
                                <path d="M3.6 2.4c-.4.4-.6 1-.6 1.7v15.8c0 .7.2 1.3.6 1.7l.1.1 8.9-8.9v-.2L3.7 2.3l-.1.1zm11.9 11.9l-2.9-2.9v-.2l2.9-2.9.1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.5 2-.1-.2zm-3 3l-8.9 5c.6.4 1.5.4 2.4-.1l9.5-5.4-3-2.9v3.4zm0-10.6V3.3l3-2.9-9.5 5.4c-.9-.5-1.8-.5-2.4-.1l8.9 5z" />
                              </svg>
                              <span>Google Play</span>
                            </a>
                          )}
                          <span className="pg-play-cta">Play Now →</span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
            )}

            {/* Coming Soon Teaser Card */}
            {!query && selectedGenre === 'All' && (
              <article className="pg-game-card pg-coming-soon">
                <div className="pg-coming-inner">
                  <span className="pg-coming-badge">Coming Soon</span>
                  <h3>More Pocket Games on the Way!</h3>
                  <p>
                    New bite-sized puzzles and cozy arcade classics are being
                    crafted for PocketGames.
                  </p>
                </div>
              </article>
            )}
          </main>
        </section>

        {/* Why PocketGames Feature Strip */}
        <section id="pg-features" className="pg-section" aria-label="Why PocketGames">
          <div className="pg-section-head">
            <div>
              <h2 className="pg-section-title">Made for Everyone</h2>
              <p className="pg-section-sub">
                Fun, safe, and smooth on every screen
              </p>
            </div>
          </div>

          <div className="pg-features-grid">
            <div className="pg-feature-card">
              <div className="pg-feature-icon" style={{ background: 'rgba(56, 189, 248, 0.16)', color: '#38bdf8' }}>
                ⚡
              </div>
              <h3>Instant Play</h3>
              <p>
                No app store waiting, no accounts, and no sign-ups. Tap any game
                and start playing in under a second.
              </p>
            </div>
            <div className="pg-feature-card">
              <div className="pg-feature-icon" style={{ background: 'rgba(236, 72, 153, 0.16)', color: '#f472b6' }}>
                🎨
              </div>
              <h3>Playful Themes</h3>
              <p>
                Customize bottles, boards, and smiling Kawaii blocks with
                bright pastel worlds and dark arcade styles.
              </p>
            </div>
            <div className="pg-feature-card">
              <div className="pg-feature-icon" style={{ background: 'rgba(34, 197, 94, 0.16)', color: '#4ade80' }}>
                📱
              </div>
              <h3>Works Offline</h3>
              <p>
                Your levels, coins, stars, and high scores save right on your
                device so you can play anywhere.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Proper Website Footer */}
      <footer className="pg-site-footer" aria-label="Site footer">
        <div className="pg-footer-inner">
          <div className="pg-footer-brand">
            <div className="pg-brand">
              <div className="pg-logo-badge" aria-hidden="true">
                <img src="/icons/icon-192.png" alt="" className="pg-logo-img" />
              </div>
              <div>
                <span className="pg-title">PocketGames</span>
                <span className="pg-subtitle">Playful browser arcade</span>
              </div>
            </div>
            <p className="pg-footer-copy">
              Built for instant fun on mobile and desktop. All progress stays
              privately on your device.
            </p>
          </div>

          <div className="pg-footer-cols">
            <div className="pg-footer-col">
              <h4>All {GAMES.length} Games</h4>
              <div className="pg-footer-games-grid">
                {GAMES.map((g) => (
                  <button
                    key={g.slug}
                    type="button"
                    className="pg-footer-link"
                    onClick={() => launchGame(g.slug)}
                  >
                    {g.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="pg-footer-col">
              <h4>Legal &amp; Support</h4>
              <button
                type="button"
                className="pg-footer-link"
                onClick={() => setInfoModal('privacy')}
              >
                Privacy Policy
              </button>
              <button
                type="button"
                className="pg-footer-link"
                onClick={() => setInfoModal('terms')}
              >
                Terms of Service
              </button>
              <button
                type="button"
                className="pg-footer-link"
                onClick={() => setInfoModal('contact')}
              >
                Contact
              </button>
              <button
                type="button"
                className="pg-footer-link"
                onClick={() => setInfoModal('about')}
              >
                About
              </button>
            </div>
          </div>
        </div>
        <div className="pg-footer-bottom">
          <span>© {new Date().getFullYear()} PocketGames Arcade</span>
          <span>•</span>
          <button
            type="button"
            className="pg-footer-inline-link"
            onClick={() => setInfoModal('privacy')}
          >
            Privacy
          </button>
          <span>•</span>
          <button
            type="button"
            className="pg-footer-inline-link"
            onClick={() => setInfoModal('terms')}
          >
            Terms
          </button>
          <span>•</span>
          <button
            type="button"
            className="pg-footer-inline-link"
            onClick={() => setInfoModal('contact')}
          >
            Contact
          </button>
        </div>
      </footer>

      {infoModal !== 'none' && (
        <div
          className="pg-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={
            infoModal === 'privacy'
              ? 'Privacy Policy'
              : infoModal === 'terms'
                ? 'Terms of Service'
                : infoModal === 'contact'
                  ? 'Contact PocketGames'
                  : 'About PocketGames'
          }
          onClick={(e) => {
            if (e.target === e.currentTarget) setInfoModal('none');
          }}
        >
          <div className="pg-overlay-card pg-info-card">
            <h2>
              {infoModal === 'privacy'
                ? 'Privacy Policy'
                : infoModal === 'terms'
                  ? 'Terms of Service'
                  : infoModal === 'contact'
                    ? 'Contact Us'
                    : 'About PocketGames'}
            </h2>
            {infoModal === 'privacy' && (
              <div className="pg-info-text">
                <p>
                  <strong>Local Progress Saving:</strong> PocketGames saves your
                  levels, high scores, coins, unlocked themes, and audio volume
                  settings locally on your device using browser{' '}
                  <code>localStorage</code>. No account or sign-in is required.
                </p>
                <p>
                  <strong>Advertising &amp; Analytics Disclosure:</strong>{' '}
                  PocketGames may display optional rewarded ads, interstitial
                  ads, or banners (such as Google AdSense / H5 Games Ads on the
                  web and Google AdMob in mobile apps) as well as basic
                  aggregated analytics to keep games free and improve
                  performance. Third-party ad partners may use cookies or device
                  identifiers in accordance with their privacy policies.
                </p>
                <p>
                  We do not sell your personal information. You can clear your
                  saved game data anytime by clearing your browser storage.
                </p>
              </div>
            )}
            {infoModal === 'terms' && (
              <div className="pg-info-text">
                <p>
                  <strong>Free Personal Use:</strong> All games on PocketGames
                  Arcade are provided for personal, non-commercial
                  entertainment.
                </p>
                <p>
                  <strong>Local Saves &amp; Availability:</strong> Game progress
                  is stored locally on your device; clearing browser data or
                  switching devices may reset saved scores and unlocked themes.
                  Games are provided &ldquo;as is&rdquo; without warranty of
                  uninterrupted availability.
                </p>
                <p>
                  <strong>Updates:</strong> We may update games, features, or
                  these terms from time to time. Continued use of PocketGames
                  constitutes acceptance of the updated terms.
                </p>
              </div>
            )}
            {infoModal === 'contact' && (
              <div className="pg-info-text">
                <p>
                  Have a bug report, game suggestion, or privacy question? We’d
                  love to hear from you!
                </p>
                <p className="pg-contact-box">
                  <span>Email:</span>{' '}
                  <a
                    href="mailto:support@pocketgames.example"
                    className="pg-contact-email"
                  >
                    support@pocketgames.example
                  </a>
                </p>
                <p>
                  Please include your device model and browser if you’re
                  reporting a gameplay or display issue.
                </p>
              </div>
            )}
            {infoModal === 'about' && (
              <div className="pg-info-text">
                <p>
                  PocketGames is an instant-play puzzle &amp; arcade collection
                  featuring 12 handcrafted games—including Water Sort, Block
                  Blast, Critter Crush, Bubble Pop, 2048 Merge, Brick Breaker,
                  Stack Tower, Parking Jam, Word Swipe, Tile Match, Fruit Merge,
                  and Flow Connect—built for smooth, distraction-free play on
                  phones, desktops, and gamepads.
                </p>
              </div>
            )}
            <div className="pg-overlay-actions">
              <button
                type="button"
                className="pg-btn pg-btn-primary"
                onClick={() => setInfoModal('none')}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}