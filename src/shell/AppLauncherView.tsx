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
        <img loading="lazy" decoding="async" src={publicAssetUrl('models/parking-jam/hero.png')} alt="" style={{ height: '108%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.3))' }} />
      </div>
    );
  }
  if (game.slug === 'stack-tower') {
    return (
      <div className="pg-tile-art" style={{ background: 'linear-gradient(180deg, #38bdf8 0%, #818cf8 55%, #f472b6 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <img loading="lazy" decoding="async" src={publicAssetUrl('models/stack-tower/hero.png')} alt="" style={{ height: '104%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.28))' }} />
      </div>
    );
  }
  if (game.slug === 'brick-breaker') {
    return (
      <div className="pg-tile-art" style={{ background: `url('${publicAssetUrl('models/brick-breaker/bg_neon.jpg')}') center/cover`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <img loading="lazy" decoding="async" src={publicAssetUrl('models/brick-breaker/hero.png')} alt="" style={{ height: '104%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.5))' }} />
      </div>
    );
  }
  if (game.slug === 'critter-crush') {
    return (
      <div className="pg-tile-art" style={{ background: `url('${publicAssetUrl('models/critter-crush/bg_farm.jpg')}') center/cover`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '0 8px', overflow: 'hidden' }}>
        {['fox', 'bunny', 'chick', 'frog', 'piggy'].map((name, i) => (
          <img loading="lazy" decoding="async" key={name} src={publicAssetUrl(`models/critter-crush/critters/${name}.png`)} alt="" style={{ width: i === 2 ? 46 : 38, height: i === 2 ? 46 : 38, objectFit: 'contain', transform: `translateY(${i % 2 === 0 ? -4 : 4}px)`, filter: 'drop-shadow(0 5px 8px rgba(0,0,0,0.34))' }} />
        ))}
      </div>
    );
  }
  if (game.slug === 'fruit-merge') {
    return (
      <div className="pg-tile-art" style={{ background: `url('${publicAssetUrl('models/fruit-merge/bg.jpg')}') center/cover`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, padding: '0 8px', overflow: 'hidden' }}>
        {[1, 3, 7, 9, 2].map((id, i) => (
          <img loading="lazy" decoding="async" key={id} src={publicAssetUrl(`models/fruit-merge/fruits/${id}.png`)} alt="" style={{ width: i === 2 ? 48 : 38, height: i === 2 ? 48 : 38, objectFit: 'contain', transform: `translateY(${i % 2 === 0 ? 4 : -4}px)`, filter: 'drop-shadow(0 5px 8px rgba(0,0,0,0.32))' }} />
        ))}
      </div>
    );
  }
  if (game.slug === 'tile-match') {
    return (
      <div className="pg-tile-art" style={{ background: `url('${publicAssetUrl('models/critter-crush/bg_farm.jpg')}') center/cover`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden' }}>
        {[0, 8, 11].map((id, i) => (
          <div key={id} style={{ width: 50, height: 58, borderRadius: 12, background: 'linear-gradient(180deg, #ffffff 0%, #f1e5cd 100%)', boxShadow: '0 5px 0 #9e8868, 0 10px 16px rgba(0,0,0,0.3)', display: 'grid', placeItems: 'center', transform: `translateY(${i === 1 ? -4 : 4}px)` }}>
            <img loading="lazy" decoding="async" src={publicAssetUrl(`models/tile-match/icons/${id}.png`)} alt="" style={{ width: 40, height: 40, objectFit: 'contain' }} />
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
