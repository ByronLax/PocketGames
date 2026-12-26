import { useMemo, useRef, useState } from 'react';
import { GAMES } from '../games/registry';
import { getDailyState } from '../sdk/dailyQuests';
import { publicAssetUrl } from '../sdk/assetUrl';
import {
  getBestScoreForGame,
  getGlobalMuted,
  setGlobalMuted,
  type GameRegistryEntry,
} from '../sdk/gameSdk';
import { getHapticsEnabled, setHapticsEnabled, triggerHaptic } from '../sdk/haptics';

interface AppLauncherViewProps {
  onSelectGame: (slug: string) => void;
}

type AppTab = 'games' | 'stats' | 'settings';
type InfoModal = 'none' | 'privacy' | 'terms' | 'contact' | 'about';

const LAST_PLAYED_KEY = 'pocketgames.shell.lastPlayed';

function getLastPlayedSlug(): string {
  try {
    const saved = window.localStorage.getItem(LAST_PLAYED_KEY);
    if (saved && GAMES.some((g) => g.slug === saved)) return saved;
  } catch {
    // ignore
  }
  return GAMES[0]?.slug ?? 'water-sort';
}

function saveLastPlayedSlug(slug: string): void {
  try {
    window.localStorage.setItem(LAST_PLAYED_KEY, slug);
  } catch {
    // ignore
  }
}

function GameCardArtwork({ game }: { game: GameRegistryEntry }) {
  if (game.slug === 'parking-jam') {
    return (
      <div className="pg-tile-art" style={{ background: 'linear-gradient(180deg, #38bdf8 0%, #7dd3fc 52%, #34d399 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <img src={publicAssetUrl('models/parking-jam/hero.png')} alt="" style={{ height: '108%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.3))' }} />
      </div>
    );
  }
  if (game.slug === 'stack-tower') {
    return (
      <div className="pg-tile-art" style={{ background: 'linear-gradient(180deg, #38bdf8 0%, #818cf8 55%, #f472b6 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <img src={publicAssetUrl('models/stack-tower/hero.png')} alt="" style={{ height: '104%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.28))' }} />
      </div>
    );
  }
  if (game.slug === 'brick-breaker') {
    return (
      <div className="pg-tile-art" style={{ background: `url('${publicAssetUrl('models/brick-breaker/bg_neon.jpg')}') center/cover`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <img src={publicAssetUrl('models/brick-breaker/hero.png')} alt="" style={{ height: '104%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.5))' }} />
      </div>
    );
  }
  if (game.slug === 'critter-crush') {
    return (
      <div className="pg-tile-art" style={{ background: `url('${publicAssetUrl('models/critter-crush/bg_farm.jpg')}') center/cover`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '0 8px', overflow: 'hidden' }}>
        {['fox', 'bunny', 'chick', 'frog', 'piggy'].map((name, i) => (
          <img key={name} src={publicAssetUrl(`models/critter-crush/critters/${name}.png`)} alt="" style={{ width: i === 2 ? 46 : 38, height: i === 2 ? 46 : 38, objectFit: 'contain', transform: `translateY(${i % 2 === 0 ? -4 : 4}px)`, filter: 'drop-shadow(0 5px 8px rgba(0,0,0,0.34))' }} />
        ))}
      </div>
    );
  }
  if (game.slug === 'fruit-merge') {
    return (
      <div className="pg-tile-art" style={{ background: `url('${publicAssetUrl('models/fruit-merge/bg.jpg')}') center/cover`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, padding: '0 8px', overflow: 'hidden' }}>
        {[1, 3, 7, 9, 2].map((id, i) => (
          <img key={id} src={publicAssetUrl(`models/fruit-merge/fruits/${id}.png`)} alt="" style={{ width: i === 2 ? 48 : 38, height: i === 2 ? 48 : 38, objectFit: 'contain', transform: `translateY(${i % 2 === 0 ? 4 : -4}px)`, filter: 'drop-shadow(0 5px 8px rgba(0,0,0,0.32))' }} />
        ))}
      </div>
    );
  }
  if (game.slug === 'tile-match') {
    return (
      <div className="pg-tile-art" style={{ background: `url('${publicAssetUrl('models/critter-crush/bg_farm.jpg')}') center/cover`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden' }}>
        {[0, 8, 11].map((id, i) => (
          <div key={id} style={{ width: 50, height: 58, borderRadius: 12, background: 'linear-gradient(180deg, #ffffff 0%, #f1e5cd 100%)', boxShadow: '0 5px 0 #9e8868, 0 10px 16px rgba(0,0,0,0.3)', display: 'grid', placeItems: 'center', transform: `translateY(${i === 1 ? -4 : 4}px)` }}>
            <img src={publicAssetUrl(`models/tile-match/icons/${id}.png`)} alt="" style={{ width: 40, height: 40, objectFit: 'contain' }} />
          </div>
        ))}
      </div>
    );
  }
  if (game.slug === 'water-sort') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs>
          <linearGradient id="ws-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="55%" stopColor="#fce7f3" />
            <stop offset="100%" stopColor="#fef9c3" />
          </linearGradient>
        </defs>
        <rect width="240" height="140" fill="url(#ws-bg)" />
        <path
          d="M 28 116 A 92 78 0 0 1 212 116"
          fill="none"
          stroke="rgba(244,114,182,0.32)"
          strokeWidth="12"
        />
        <rect x="52" y="28" width="32" height="84" rx="16" fill="rgba(255,255,255,0.6)" stroke="#64748b" strokeWidth="2.5" />
        <rect x="56" y="82" width="24" height="26" rx="10" fill="#38bdf8" />
        <rect x="56" y="62" width="24" height="22" fill="#f43f5e" />
        <rect x="56" y="44" width="24" height="20" fill="#fbbf24" />
        <rect x="104" y="18" width="32" height="84" rx="16" fill="rgba(255,255,255,0.7)" stroke="#0284c7" strokeWidth="2.8" />
        <rect x="108" y="72" width="24" height="26" rx="10" fill="#a855f7" />
        <rect x="108" y="52" width="24" height="22" fill="#38bdf8" />
        <rect x="108" y="34" width="24" height="20" fill="#38bdf8" />
        <rect x="156" y="28" width="32" height="84" rx="16" fill="rgba(255,255,255,0.6)" stroke="#64748b" strokeWidth="2.5" />
        <rect x="160" y="82" width="24" height="26" rx="10" fill="#22c55e" />
        <rect x="160" y="62" width="24" height="22" fill="#22c55e" />
      </svg>
    );
  }

  if (game.slug === 'tile-match') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs>
          <linearGradient id="tm-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="55%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#fce7f3" />
          </linearGradient>
        </defs>
        <rect width="240" height="140" fill="url(#tm-bg)" />
        <rect x="44" y="34" width="44" height="50" rx="11" fill="#cbd5e1" />
        <rect x="44" y="28" width="44" height="50" rx="11" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="66" cy="53" r="11" fill="#fb7185" />
        <rect x="152" y="34" width="44" height="50" rx="11" fill="#cbd5e1" />
        <rect x="152" y="28" width="44" height="50" rx="11" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
        <polygon points="174,41 185,62 163,62" fill="#38bdf8" />
        <rect x="76" y="48" width="48" height="54" rx="12" fill="#d97706" />
        <rect x="76" y="42" width="48" height="54" rx="12" fill="#fffbeb" stroke="#f59e0b" strokeWidth="2.5" />
        <circle cx="100" cy="69" r="12" fill="#f59e0b" />
        <rect x="116" y="40" width="48" height="54" rx="12" fill="#16a34a" />
        <rect x="116" y="34" width="48" height="54" rx="12" fill="#ffffff" stroke="#22c55e" strokeWidth="2.5" />
        <circle cx="140" cy="61" r="12" fill="#22c55e" />
        <path d="M135 61l4 4 7-8" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    );
  }

  if (game.slug === 'fruit-merge') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs>
          <linearGradient id="fm-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff5d6" />
            <stop offset="55%" stopColor="#ffd8a8" />
            <stop offset="100%" stopColor="#ffc2b4" />
          </linearGradient>
        </defs>
        <rect width="240" height="140" fill="url(#fm-bg)" />
        <rect x="52" y="20" width="136" height="102" rx="16" fill="rgba(255,255,255,0.52)" stroke="#ffffff" strokeWidth="3" />
        <circle cx="116" cy="84" r="30" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
        <circle cx="108" cy="81" r="2.5" fill="#1e293b" />
        <circle cx="124" cy="81" r="2.5" fill="#1e293b" />
        <path d="M112 88c2 2.5 6 2.5 8 0" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <circle cx="158" cy="94" r="19" fill="#ff9f1c" stroke="#ea580c" strokeWidth="2" />
        <circle cx="153" cy="92" r="2" fill="#1e293b" />
        <circle cx="163" cy="92" r="2" fill="#1e293b" />
        <circle cx="78" cy="96" r="17" fill="#a855f7" stroke="#7e22ce" strokeWidth="2" />
        <circle cx="74" cy="94" r="1.8" fill="#1e293b" />
        <circle cx="82" cy="94" r="1.8" fill="#1e293b" />
        <circle cx="120" cy="34" r="11" fill="#ff4d6d" stroke="#fff" strokeWidth="2" />
      </svg>
    );
  }

  if (game.slug === 'flow-connect') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs>
          <linearGradient id="fc-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="55%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#090d1a" />
          </linearGradient>
        </defs>
        <rect width="240" height="140" fill="url(#fc-bg)" />
        <g stroke="rgba(148,163,184,0.18)" strokeWidth="1.5">
          <line x1="60" y1="20" x2="60" y2="120" />
          <line x1="100" y1="20" x2="100" y2="120" />
          <line x1="140" y1="20" x2="140" y2="120" />
          <line x1="180" y1="20" x2="180" y2="120" />
          <line x1="36" y1="44" x2="204" y2="44" />
          <line x1="36" y1="70" x2="204" y2="70" />
          <line x1="36" y1="96" x2="204" y2="96" />
        </g>
        <path d="M56 36 H120 V102 H184" fill="none" stroke="#38bdf8" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M56 102 H88 V68 H184 V36" fill="none" stroke="#ff4d6d" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M148 36 V56" fill="none" stroke="#4ade80" strokeWidth="10" strokeLinecap="round" />
        <circle cx="56" cy="36" r="9" fill="#38bdf8" />
        <circle cx="184" cy="102" r="9" fill="#38bdf8" />
        <circle cx="56" cy="102" r="9" fill="#ff4d6d" />
        <circle cx="184" cy="36" r="9" fill="#ff4d6d" />
        <circle cx="148" cy="36" r="9" fill="#4ade80" />
      </svg>
    );
  }

  if (game.slug === 'critter-crush') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs>
          <linearGradient id="cc-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#dff6ff" />
            <stop offset="52%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#fce7f3" />
          </linearGradient>
        </defs>
        <rect width="240" height="140" fill="url(#cc-bg)" />
        <polygon points="44,48 48,26 62,40" fill="#fb923c" />
        <polygon points="88,48 84,26 70,40" fill="#fb923c" />
        <circle cx="66" cy="60" r="24" fill="#fb923c" stroke="#fff" strokeWidth="2.5" />
        <circle cx="58" cy="57" r="3" fill="#1e293b" />
        <circle cx="74" cy="57" r="3" fill="#1e293b" />
        <circle cx="66" cy="63" r="2.5" fill="#f43f5e" />
        <circle cx="120" cy="52" r="14" fill="#fff" />
        <circle cx="136" cy="60" r="14" fill="#fff" />
        <circle cx="104" cy="60" r="14" fill="#fff" />
        <circle cx="120" cy="74" r="14" fill="#fff" />
        <circle cx="120" cy="62" r="17" fill="#fde68a" />
        <circle cx="114" cy="60" r="2.6" fill="#1e293b" />
        <circle cx="126" cy="60" r="2.6" fill="#1e293b" />
        <circle cx="156" cy="44" r="9" fill="#db2777" />
        <circle cx="192" cy="44" r="9" fill="#db2777" />
        <circle cx="174" cy="62" r="24" fill="#f9a8d4" stroke="#fff" strokeWidth="2.5" />
        <circle cx="166" cy="58" r="3" fill="#1e293b" />
        <circle cx="182" cy="58" r="3" fill="#1e293b" />
        <ellipse cx="174" cy="68" rx="8" ry="5" fill="#f472b6" />
        <polygon points="120,94 124,105 136,105 126,112 130,123 120,116 110,123 114,112 104,105 116,105" fill="#facc15" stroke="#fff" strokeWidth="2" />
      </svg>
    );
  }

  if (game.slug === 'bubble-pop') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs>
          <linearGradient id="app-bp-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="52%" stopColor="#312e81" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
          <radialGradient id="app-bp-r" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#ffe4ea" />
            <stop offset="32%" stopColor="#ff5d8f" />
            <stop offset="76%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#881337" />
          </radialGradient>
          <radialGradient id="app-bp-b" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#e0f7ff" />
            <stop offset="32%" stopColor="#38bdf8" />
            <stop offset="76%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </radialGradient>
          <radialGradient id="app-bp-y" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#fefce8" />
            <stop offset="32%" stopColor="#facc15" />
            <stop offset="76%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <radialGradient id="app-bp-g" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="32%" stopColor="#4ade80" />
            <stop offset="76%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#14532d" />
          </radialGradient>
          <radialGradient id="app-bp-p" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#fae8ff" />
            <stop offset="32%" stopColor="#d946ef" />
            <stop offset="76%" stopColor="#9333ea" />
            <stop offset="100%" stopColor="#4c1d95" />
          </radialGradient>
        </defs>
        <rect width="240" height="140" fill="url(#app-bp-bg)" />
        <circle cx="74" cy="41" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="112" cy="41" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="150" cy="41" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="93" cy="74" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="131" cy="74" r="18" fill="rgba(15,23,42,0.36)" />
        <circle cx="74" cy="38" r="18" fill="url(#app-bp-r)" stroke="rgba(255,255,255,0.45)" />
        <ellipse cx="68" cy="31" rx="6.2" ry="3.4" transform="rotate(-32 68 31)" fill="rgba(255,255,255,0.86)" />
        <circle cx="112" cy="38" r="18" fill="url(#app-bp-b)" stroke="rgba(255,255,255,0.45)" />
        <ellipse cx="106" cy="31" rx="6.2" ry="3.4" transform="rotate(-32 106 31)" fill="rgba(255,255,255,0.86)" />
        <circle cx="150" cy="38" r="18" fill="url(#app-bp-y)" stroke="rgba(255,255,255,0.45)" />
        <ellipse cx="144" cy="31" rx="6.2" ry="3.4" transform="rotate(-32 144 31)" fill="rgba(255,255,255,0.88)" />
        <circle cx="93" cy="71" r="18" fill="url(#app-bp-p)" stroke="rgba(255,255,255,0.45)" />
        <ellipse cx="87" cy="64" rx="6.2" ry="3.4" transform="rotate(-32 87 64)" fill="rgba(255,255,255,0.86)" />
        <circle cx="131" cy="71" r="18" fill="url(#app-bp-g)" stroke="rgba(255,255,255,0.45)" />
        <ellipse cx="125" cy="64" rx="6.2" ry="3.4" transform="rotate(-32 125 64)" fill="rgba(255,255,255,0.86)" />
        <circle cx="136" cy="105" r="2.8" fill="#fff" opacity="0.9" />
        <circle cx="148" cy="95" r="2.4" fill="#fff" opacity="0.75" />
        <ellipse cx="120" cy="132" rx="26" ry="8" fill="#334155" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        <circle cx="120" cy="119" r="14" fill="url(#app-bp-r)" stroke="#fff" strokeWidth="2" />
        <ellipse cx="115" cy="114" rx="4.6" ry="2.4" transform="rotate(-32 115 114)" fill="rgba(255,255,255,0.88)" />
      </svg>
    );
  }
  if (game.slug === 'merge-2048') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs><linearGradient id="app-m2-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fff7ed" /><stop offset="100%" stopColor="#fbcfe8" /></linearGradient></defs>
        <rect width="240" height="140" fill="url(#app-m2-bg)" />
        <rect x="62" y="16" width="116" height="108" rx="16" fill="#c4a484" stroke="#fff" strokeWidth="2.5" />
        <rect x="70" y="28" width="46" height="40" rx="9" fill="#9a3412" /><rect x="70" y="24" width="46" height="40" rx="9" fill="#fb923c" stroke="#fed7aa" /><text x="93" y="49" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">128</text>
        <rect x="124" y="28" width="46" height="40" rx="9" fill="#881337" /><rect x="124" y="24" width="46" height="40" rx="9" fill="#f43f5e" stroke="#fda4af" /><text x="147" y="49" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">512</text>
        <rect x="70" y="78" width="46" height="40" rx="9" fill="#0c4a6e" /><rect x="70" y="74" width="46" height="40" rx="9" fill="#38bdf8" stroke="#bae6fd" /><text x="93" y="99" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="900">1024</text>
        <rect x="124" y="78" width="46" height="40" rx="9" fill="#78350f" /><rect x="124" y="74" width="46" height="40" rx="9" fill="#facc15" stroke="#fef9c3" /><text x="147" y="99" textAnchor="middle" fill="#713f12" fontSize="13" fontWeight="900">2048</text>
      </svg>
    );
  }
  if (game.slug === 'brick-breaker') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs>
          <linearGradient id="app-brk-bg" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor="#090d1e" />
            <stop offset="55%" stopColor="#161f42" />
            <stop offset="100%" stopColor="#0b1024" />
          </linearGradient>
          <radialGradient id="app-brk-ball" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#0284c7" />
          </radialGradient>
        </defs>
        <rect width="240" height="140" fill="url(#app-brk-bg)" />
        {[
          { x: 28, y: 20, top: '#fda4af', mid: '#f43f5e', bot: '#9f1239', hp: '12' },
          { x: 94, y: 20, top: '#fde047', mid: '#eab308', bot: '#854d0e', hp: '18' },
          { x: 160, y: 20, top: '#7dd3fc', mid: '#0ea5e9', bot: '#075985', hp: '9' },
          { x: 61, y: 52, top: '#d8b4fe', mid: '#a855f7', bot: '#581c87', hp: '15' },
          { x: 127, y: 52, top: '#86efac', mid: '#22c55e', bot: '#14532d', hp: '7' },
        ].map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.y + 4} width="52" height="22" rx="6" fill={b.bot} />
            <rect x={b.x} y={b.y} width="52" height="21" rx="6" fill={b.mid} stroke={b.top} strokeWidth="1.2" />
            <rect x={b.x + 4} y={b.y + 2.5} width="44" height="5" rx="2.5" fill="rgba(255,255,255,0.38)" />
            <rect x={b.x + 15} y={b.y + 5} width="22" height="11" rx="5.5" fill="rgba(15,23,42,0.42)" />
            <text x={b.x + 26} y={b.y + 13.5} textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="900">{b.hp}</text>
          </g>
        ))}
        <path d="M120 124 L154 80" stroke="rgba(56,189,248,0.32)" strokeWidth="10" strokeLinecap="round" />
        <path d="M128 114 L154 80" stroke="rgba(186,230,253,0.75)" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="154" cy="80" r="9.5" fill="rgba(56,189,248,0.28)" />
        <circle cx="154" cy="80" r="6.2" fill="url(#app-brk-ball)" />
        <circle cx="137" cy="102" r="5" fill="url(#app-brk-ball)" opacity="0.9" />
        <rect x="114" y="114" width="12" height="14" rx="4" transform="rotate(34 120 126)" fill="#64748b" stroke="#bae6fd" strokeWidth="1.2" />
        <ellipse cx="120" cy="130" rx="18" ry="7" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
        <circle cx="120" cy="128" r="5.5" fill="#38bdf8" />
      </svg>
    );
  }
  if (game.slug === 'stack-tower') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs><linearGradient id="app-st-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#93c5fd" /><stop offset="55%" stopColor="#fce7f3" /><stop offset="100%" stopColor="#fef08a" /></linearGradient></defs>
        <rect width="240" height="140" fill="url(#app-st-bg)" />
        <polygon points="120,110 176,86 176,104 120,128" fill="#0284c7" />
        <polygon points="120,110 64,86 64,104 120,128" fill="#38bdf8" />
        <polygon points="120,62 176,86 120,110 64,86" fill="#bae6fd" />
        <polygon points="120,90 166,70 166,86 120,106" fill="#9d174d" />
        <polygon points="120,90 74,70 74,86 120,106" fill="#ec4899" />
        <polygon points="120,50 166,70 120,90 74,70" fill="#fbcfe8" />
        <polygon points="120,70 156,54 156,69 120,85" fill="#6b21a8" />
        <polygon points="120,70 84,54 84,69 120,85" fill="#a855f7" />
        <polygon points="120,38 156,54 120,70 84,54" fill="#e9d5ff" />
        <polygon points="120,51 148,39 148,52 120,64" fill="#b45309" />
        <polygon points="120,51 92,39 92,52 120,64" fill="#facc15" />
        <polygon points="120,26 148,39 120,51 92,39" fill="#fef08a" />
      </svg>
    );
  }
  if (game.slug === 'parking-jam') {
    return (
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <rect width="240" height="140" fill="#64748b" />
        <rect x="12" y="12" width="214" height="116" rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="3" />
        <g stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" strokeDasharray="5 4">
          <line x1="82" y1="16" x2="82" y2="124" />
          <line x1="132" y1="16" x2="132" y2="124" />
          <line x1="182" y1="16" x2="182" y2="124" />
        </g>
        <rect x="220" y="50" width="20" height="40" fill="#334155" />
        <path d="M225 64 L232 70 L225 76" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* 3D Red Sports Coupe */}
        <g transform="translate(26, 53)">
          <rect x="2" y="6" width="76" height="30" rx="9" fill="rgba(15,23,42,0.45)" />
          <rect x="11" y="-2" width="12" height="5" rx="2" fill="#0f172a" />
          <rect x="53" y="-2" width="12" height="5" rx="2" fill="#0f172a" />
          <rect x="11" y="29" width="12" height="5" rx="2" fill="#0f172a" />
          <rect x="53" y="29" width="12" height="5" rx="2" fill="#0f172a" />
          <rect x="0" y="4" width="76" height="28" rx="9" fill="#9f1239" />
          <rect x="0" y="0" width="76" height="27" rx="9" fill="#f43f5e" stroke="#fda4af" strokeWidth="1" />
          <rect x="6" y="10" width="64" height="3" fill="rgba(255,255,255,0.85)" />
          <rect x="6" y="15" width="64" height="3" fill="rgba(255,255,255,0.85)" />
          <rect x="18" y="4" width="40" height="19" rx="6" fill="#0f172a" />
          <rect x="23" y="5.5" width="24" height="16" rx="4" fill="#fb7185" />
          <text x="35" y="16.5" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="900">★</text>
        </g>
        {/* 3D Blue City Tour Bus */}
        <g transform="translate(114, 22)">
          <rect x="3" y="5" width="34" height="86" rx="8" fill="rgba(15,23,42,0.45)" />
          <rect x="-2" y="12" width="5" height="11" rx="2" fill="#0f172a" />
          <rect x="31" y="12" width="5" height="11" rx="2" fill="#0f172a" />
          <rect x="-2" y="63" width="5" height="11" rx="2" fill="#0f172a" />
          <rect x="31" y="63" width="5" height="11" rx="2" fill="#0f172a" />
          <rect x="0" y="4" width="34" height="84" rx="7" fill="#0369a1" />
          <rect x="0" y="0" width="34" height="82" rx="7" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1" />
          <rect x="4" y="4" width="26" height="11" rx="4" fill="#0f172a" />
          {[19, 33, 47, 61].map((wy) => (
            <g key={wy}>
              <rect x="2.5" y={wy} width="4" height="10" rx="1.5" fill="#0f172a" />
              <rect x="27.5" y={wy} width="4" height="10" rx="1.5" fill="#0f172a" />
            </g>
          ))}
          <rect x="10" y="23" width="14" height="16" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <rect x="10" y="47" width="14" height="16" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
        </g>
        {/* 3D Yellow NYC Taxi */}
        <g transform="translate(164, 48)">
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
      <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
        <defs><linearGradient id="app-ws2-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#86efac" /><stop offset="55%" stopColor="#dcfce7" /><stop offset="100%" stopColor="#fef08a" /></linearGradient></defs>
        <rect width="240" height="140" fill="url(#app-ws2-bg)" />
        <circle cx="120" cy="74" r="48" fill="rgba(15,23,42,0.14)" />
        <circle cx="120" cy="70" r="47" fill="rgba(255,255,255,0.94)" stroke="#fff" strokeWidth="3" />
        <polyline points="86,80 120,42 154,80" fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity="0.82" />
        <circle cx="120" cy="46" r="16" fill="#047857" /><circle cx="120" cy="42" r="16" fill="#10b981" stroke="#fff" strokeWidth="2" /><text x="120" y="47" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">W</text>
        <circle cx="154" cy="84" r="16" fill="#0369a1" /><circle cx="154" cy="80" r="16" fill="#0ea5e9" stroke="#fff" strokeWidth="2" /><text x="154" y="85" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">O</text>
        <circle cx="86" cy="84" r="16" fill="#b45309" /><circle cx="86" cy="80" r="16" fill="#f59e0b" stroke="#fff" strokeWidth="2" /><text x="86" y="85" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">R</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 140" className="pg-tile-art" aria-hidden="true">
      <defs>
        <linearGradient id="bb-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="55%" stopColor="#312e81" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="240" height="140" fill="url(#bb-bg)" />
      <g transform="translate(56, 22)">
        <rect x="0" y="0" width="28" height="28" rx="7" fill="#f59e0b" />
        <rect x="33" y="0" width="28" height="28" rx="7" fill="#f59e0b" />
        <rect x="66" y="0" width="28" height="28" rx="7" fill="rgba(30,41,59,0.75)" stroke="rgba(148,163,184,0.22)" />
        <rect x="99" y="0" width="28" height="28" rx="7" fill="#38bdf8" />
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

function formatBest(game: GameRegistryEntry): string {
  const best = getBestScoreForGame(game.slug);
  if (best <= 0) return 'New';
  return game.scoreUnit ? `${game.scoreUnit} ${best}` : best.toLocaleString();
}

export function AppLauncherView({ onSelectGame }: AppLauncherViewProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('games');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [muted, setMuted] = useState<boolean>(() => getGlobalMuted());
  const [haptics, setHaptics] = useState<boolean>(() => getHapticsEnabled());
  const [infoModal, setInfoModal] = useState<InfoModal>('none');
  const [lastPlayedSlug] = useState<string>(() => getLastPlayedSlug());
  const daily = getDailyState();
  const mainRef = useRef<HTMLElement | null>(null);

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    mainRef.current?.scrollTo({ top: 0 });
  };

  const handleLaunchGame = (slug: string) => {
    saveLastPlayedSlug(slug);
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
        game.genre.toLowerCase().includes(q);
      return matchesGenre && matchesQuery;
    });
  }, [query, selectedGenre]);

  const continueGame = useMemo(
    () => GAMES.find((g) => g.slug === lastPlayedSlug) ?? GAMES[0],
    [lastPlayedSlug],
  );

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setGlobalMuted(next);
  };

  return (
    <div className="pg-app-shell">
      {/* Compact Native App Header */}
      <header className="pg-app-bar">
        <div className="pg-app-bar-inner">
          <div className="pg-app-brand">
            <div className="pg-logo-badge" aria-hidden="true">
              <img src="/icons/icon-192.png" alt="" className="pg-logo-img" />
            </div>
            <div className="pg-app-brand-text">
              <span className="pg-app-name">PocketGames</span>
              <span className="pg-app-sub">{GAMES.length} Instant Games</span>
            </div>
          </div>

          <div className="pg-app-actions">
            {activeTab === 'games' && (
              <button
                type="button"
                className={`pg-app-icon-btn ${searchOpen ? 'is-active' : ''}`}
                onClick={() => {
                  setSearchOpen((v) => !v);
                  if (searchOpen) setQuery('');
                }}
                aria-label="Search games"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            )}
            <button
              type="button"
              className="pg-app-icon-btn"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  <path d="M19 5a10 10 0 0 1 0 14" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {activeTab === 'games' && searchOpen && (
          <div className="pg-app-search-bar">
            <input
              type="search"
              className="pg-search-input"
              placeholder="Search games..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search games"
              autoFocus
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
        )}
      </header>

      {/* Main Scrollable App Content */}
      <main ref={mainRef} className="pg-app-main">
        {activeTab === 'games' && (
          <div className="pg-app-content">
            {/* Compact Continue Playing Banner */}
            {continueGame && !query && selectedGenre === 'All' && (
              <button
                type="button"
                className="pg-continue-card"
                style={{ '--game-accent': continueGame.accent } as React.CSSProperties}
                onClick={() => handleLaunchGame(continueGame.slug)}
              >
                <div className="pg-continue-thumb">
                  <GameCardArtwork game={continueGame} />
                </div>
                <div className="pg-continue-info">
                  <span className="pg-continue-eyebrow">Quick Resume</span>
                  <strong className="pg-continue-title">{continueGame.title}</strong>
                  <span className="pg-continue-meta">
                    {continueGame.badgeLabel ?? 'Best'}: {formatBest(continueGame)}
                  </span>
                </div>
                <span className="pg-continue-play">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="6 4 20 12 6 20 6 4" />
                  </svg>
                  Play
                </span>
              </button>
            )}

            {/* Category Filter Chips */}
            <div className="pg-app-section-row">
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
              <span className="pg-app-count">{filteredGames.length} games</span>
            </div>

            {/* Clean Native App Tile Grid */}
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
                  Show all games
                </button>
              </div>
            ) : (
              <div className="pg-app-grid" aria-label="Games library">
                {filteredGames.map((game) => (
                  <button
                    key={game.slug}
                    type="button"
                    className="pg-app-tile"
                    style={{ '--game-accent': game.accent } as React.CSSProperties}
                    onClick={() => handleLaunchGame(game.slug)}
                  >
                    <div className="pg-tile-media">
                      <GameCardArtwork game={game} />
                      <span className="pg-tile-badge">{formatBest(game)}</span>
                    </div>
                    <div className="pg-tile-info">
                      <span className="pg-tile-title">{game.title}</span>
                      <span className="pg-tile-genre">{game.genre}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="pg-app-content">
            <div className="pg-daily-card">
              <div className="pg-daily-head">
                <strong>Daily Quests</strong>
                <span className="pg-streak-badge">🔥 {daily.streak} Day Streak</span>
              </div>
              <div className="pg-quest-list">
                {daily.quests.map((q) => (
                  <div key={q.id} className={`pg-quest-row ${q.done ? 'is-done' : ''}`}>
                    <span className="pg-quest-check">{q.done ? '✓' : '○'}</span>
                    <span>{q.title}</span>
                  </div>
                ))}
              </div>
            </div>

            <h1 className="pg-app-page-title">Your Progress</h1>
            <div className="pg-stats-list">
              {GAMES.map((game) => (
                <div
                  key={game.slug}
                  className="pg-stat-row"
                  style={{ '--game-accent': game.accent } as React.CSSProperties}
                >
                  <div className="pg-stat-thumb">
                    <GameCardArtwork game={game} />
                  </div>
                  <div className="pg-stat-info">
                    <strong>{game.title}</strong>
                    <span>
                      {game.badgeLabel ?? 'Best'}: <b>{formatBest(game)}</b>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="pg-stat-play-btn"
                    onClick={() => handleLaunchGame(game.slug)}
                  >
                    Play
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="pg-app-content">
            <h1 className="pg-app-page-title">Settings</h1>

            <div className="pg-settings-group">
              <div className="pg-settings-label">Preferences</div>
              <button
                type="button"
                className="pg-settings-item"
                onClick={toggleMute}
              >
                <span>Master Sound</span>
                <span className={`pg-settings-pill ${muted ? '' : 'is-on'}`}>
                  {muted ? 'Muted' : 'On'}
                </span>
              </button>
              <button
                type="button"
                className="pg-settings-item"
                onClick={() => {
                  const next = !haptics;
                  setHaptics(next);
                  setHapticsEnabled(next);
                  if (next) triggerHaptic('medium');
                }}
              >
                <span>Haptic Vibration</span>
                <span className={`pg-settings-pill ${haptics ? 'is-on' : ''}`}>
                  {haptics ? 'On' : 'Off'}
                </span>
              </button>
            </div>

            <div className="pg-settings-group">
              <div className="pg-settings-label">Controller &amp; Handheld</div>
              <div className="pg-settings-info-card">
                <p>
                  Works automatically with <strong>Xbox</strong>,{' '}
                  <strong>PlayStation</strong>, <strong>Nintendo Switch</strong>,
                  and handheld controllers.
                </p>
                <div className="pg-gp-legend">
                  <span>D-Pad / Stick: Move</span>
                  <span>A / ✕: Select</span>
                  <span>B / ○: Back</span>
                  <span>X/Y · □/△: Helpers</span>
                </div>
              </div>
            </div>

            <div className="pg-settings-group">
              <div className="pg-settings-label">App &amp; Legal</div>
              <button
                type="button"
                className="pg-settings-item"
                onClick={() => setInfoModal('privacy')}
              >
                <span>Privacy Policy</span>
                <span className="pg-chevron">›</span>
              </button>
              <button
                type="button"
                className="pg-settings-item"
                onClick={() => setInfoModal('terms')}
              >
                <span>Terms of Service</span>
                <span className="pg-chevron">›</span>
              </button>
              <button
                type="button"
                className="pg-settings-item"
                onClick={() => setInfoModal('contact')}
              >
                <span>Contact Support</span>
                <span className="pg-chevron">›</span>
              </button>
              <button
                type="button"
                className="pg-settings-item"
                onClick={() => setInfoModal('about')}
              >
                <span>About PocketGames</span>
                <span className="pg-chevron">›</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Fixed Native Bottom Tab Bar */}
      <nav className="pg-tabbar" aria-label="App navigation">
        <button
          type="button"
          className={`pg-tab-btn ${activeTab === 'games' ? 'is-active' : ''}`}
          onClick={() => switchTab('games')}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1.8" />
            <rect x="14" y="3" width="7" height="7" rx="1.8" />
            <rect x="3" y="14" width="7" height="7" rx="1.8" />
            <rect x="14" y="14" width="7" height="7" rx="1.8" />
          </svg>
          <span>Games</span>
        </button>

        <button
          type="button"
          className={`pg-tab-btn ${activeTab === 'stats' ? 'is-active' : ''}`}
          onClick={() => switchTab('stats')}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 21h8" />
            <path d="M12 17v4" />
            <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
            <path d="M7 6H4v2a3 3 0 0 0 3 3" />
            <path d="M17 6h3v2a3 3 0 0 1-3 3" />
          </svg>
          <span>Progress</span>
        </button>

        <button
          type="button"
          className={`pg-tab-btn ${activeTab === 'settings' ? 'is-active' : ''}`}
          onClick={() => switchTab('settings')}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Settings</span>
        </button>
      </nav>

      {/* Native Sheet Modal for Legal & About */}
      {infoModal !== 'none' && (
        <div
          className="pg-overlay"
          role="dialog"
          aria-modal="true"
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
                    ? 'Contact Support'
                    : 'About PocketGames'}
            </h2>
            {infoModal === 'privacy' && (
              <div className="pg-info-text">
                <p>
                  <strong>Local Progress Saving:</strong> PocketGames saves your
                  levels, high scores, themes, and audio preferences locally on
                  your device using browser <code>localStorage</code>. No
                  account is required.
                </p>
                <p>
                  <strong>Advertising &amp; Analytics Disclosure:</strong>{' '}
                  PocketGames may display optional rewarded ads, interstitial
                  ads, or banners (such as Google AdSense / H5 Games Ads on the
                  web and Google AdMob in mobile apps) to keep games free.
                </p>
                <p>
                  We do not sell your personal information. Clear your browser
                  storage anytime to reset local save data.
                </p>
              </div>
            )}
            {infoModal === 'terms' && (
              <div className="pg-info-text">
                <p>
                  All games in PocketGames are provided for personal,
                  non-commercial entertainment. Progress is saved locally on
                  your device and games are provided &ldquo;as is&rdquo;.
                </p>
              </div>
            )}
            {infoModal === 'contact' && (
              <div className="pg-info-text">
                <p>
                  Have a bug report, game request, or privacy question? Reach
                  out anytime:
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
              </div>
            )}
            {infoModal === 'about' && (
              <div className="pg-info-text">
                <p>
                  PocketGames is an instant-play mobile &amp; handheld game
                  launcher featuring Water Sort, Block Blast, Tile Match, Fruit
                  Merge, and Flow Connect — with full touch and controller
                  support.
                </p>
              </div>
            )}
            <div className="pg-overlay-actions">
              <button
                type="button"
                className="pg-btn pg-btn-primary"
                data-close="1"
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
