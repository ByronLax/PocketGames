import { useMemo, useState } from 'react';
import { GAMES } from '../games/registry';
import {
  getBestScoreForGame,
  getGlobalMuted,
  setGlobalMuted,
  type GameRegistryEntry,
} from '../sdk/gameSdk';

interface HomeViewProps {
  onSelectGame: (slug: string) => void;
}

function GameCardArtwork({ game }: { game: GameRegistryEntry }) {
  if (game.slug === 'water-sort') {
    return (
      <svg viewBox="0 0 180 96" className="pg-card-art" aria-hidden="true">
        <defs>
          <linearGradient id="ws-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <rect width="180" height="96" rx="14" fill="url(#ws-bg)" />
        {/* Tube 1 */}
        <rect x="34" y="18" width="24" height="62" rx="12" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
        <rect x="37" y="58" width="18" height="19" rx="7" fill="#38bdf8" />
        <rect x="37" y="42" width="18" height="16" fill="#f43f5e" />
        <rect x="37" y="28" width="18" height="14" fill="#fbbf24" />
        {/* Tube 2 */}
        <rect x="78" y="12" width="24" height="62" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
        <rect x="81" y="52" width="18" height="19" rx="7" fill="#a855f7" />
        <rect x="81" y="36" width="18" height="16" fill="#38bdf8" />
        <rect x="81" y="22" width="18" height="14" fill="#38bdf8" />
        {/* Tube 3 */}
        <rect x="122" y="18" width="24" height="62" rx="12" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
        <rect x="125" y="58" width="18" height="19" rx="7" fill="#22c55e" />
        <rect x="125" y="42" width="18" height="16" fill="#22c55e" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 180 96" className="pg-card-art" aria-hidden="true">
      <defs>
        <linearGradient id="bb-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ec4899" stopOpacity="0.14" />
        </linearGradient>
      </defs>
      <rect width="180" height="96" rx="14" fill="url(#bb-bg)" />
      {/* Mini 4x4 block cluster */}
      <g transform="translate(50, 14)">
        <rect x="0" y="0" width="18" height="18" rx="4" fill="#f59e0b" />
        <rect x="21" y="0" width="18" height="18" rx="4" fill="#f59e0b" />
        <rect x="42" y="0" width="18" height="18" rx="4" fill="#1e293b" stroke="#334155" />
        <rect x="63" y="0" width="18" height="18" rx="4" fill="#38bdf8" />

        <rect x="0" y="21" width="18" height="18" rx="4" fill="#f59e0b" />
        <rect x="21" y="21" width="18" height="18" rx="4" fill="#ec4899" />
        <rect x="42" y="21" width="18" height="18" rx="4" fill="#ec4899" />
        <rect x="63" y="21" width="18" height="18" rx="4" fill="#38bdf8" />

        <rect x="0" y="42" width="18" height="18" rx="4" fill="#22c55e" />
        <rect x="21" y="42" width="18" height="18" rx="4" fill="#22c55e" />
        <rect x="42" y="42" width="18" height="18" rx="4" fill="#ec4899" />
        <rect x="63" y="42" width="18" height="18" rx="4" fill="#1e293b" stroke="#334155" />
      </g>
    </svg>
  );
}

export function HomeView({ onSelectGame }: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [muted, setMuted] = useState<boolean>(() => getGlobalMuted());
  const [infoModal, setInfoModal] = useState<'none' | 'privacy' | 'about'>('none');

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

  return (
    <div className="pg-home">
      <header className="pg-header">
        <div className="pg-brand">
          <div className="pg-logo-badge" aria-hidden="true">
            PG
          </div>
          <div>
            <h1 className="pg-title">PocketGames</h1>
            <p className="pg-subtitle">Instant-play mobile arcade</p>
          </div>
        </div>
        <button
          type="button"
          className="pg-icon-btn"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          title={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </header>

      <section className="pg-controls" aria-label="Search and filter games">
        <div className="pg-search-wrap">
          <input
            type="search"
            className="pg-search-input"
            placeholder="Search games or genres..."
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
      </section>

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

            return (
              <article
                key={game.slug}
                className="pg-game-card"
                style={{ '--game-accent': game.accent } as React.CSSProperties}
              >
                <div
                  className="pg-card-clickable"
                  onClick={() => onSelectGame(game.slug)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectGame(game.slug);
                    }
                  }}
                >
                  <div className="pg-card-media">
                    <GameCardArtwork game={game} />
                    <span className="pg-best-badge">
                      {game.badgeLabel ?? 'Best'}: <strong>{bestText}</strong>
                    </span>
                  </div>

                  <div className="pg-card-body">
                    <div className="pg-card-top">
                      <h2 className="pg-card-title">{game.title}</h2>
                      <span className="pg-genre-tag">{game.genre}</span>
                    </div>
                    <p className="pg-card-desc">{game.description}</p>
                    <p className="pg-card-hint">{game.controlsHint}</p>
                  </div>

                  <div className="pg-card-footer">
                    <span className="pg-play-cta">Play Now →</span>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </main>

      <footer className="pg-footer" aria-label="App information">
        <span>PocketGames v1.0</span>
        <span aria-hidden="true">•</span>
        <button
          type="button"
          className="pg-footer-link"
          onClick={() => setInfoModal('privacy')}
        >
          Privacy Policy
        </button>
        <span aria-hidden="true">•</span>
        <button
          type="button"
          className="pg-footer-link"
          onClick={() => setInfoModal('about')}
        >
          About
        </button>
      </footer>

      {infoModal !== 'none' && (
        <div
          className="pg-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={infoModal === 'privacy' ? 'Privacy Policy' : 'About PocketGames'}
          onClick={(e) => {
            if (e.target === e.currentTarget) setInfoModal('none');
          }}
        >
          <div className="pg-overlay-card pg-info-card">
            <h2>
              {infoModal === 'privacy' ? 'Privacy Policy' : 'About PocketGames'}
            </h2>
            {infoModal === 'privacy' ? (
              <div className="pg-info-text">
                <p>
                  PocketGames respects your privacy. Game progress, high scores,
                  unlocked themes, and audio preferences are saved locally on
                  your device using browser storage.
                </p>
                <p>
                  We do not collect, sell, or share personal information, account
                  credentials, or location data. Games work offline without
                  requiring sign-in.
                </p>
              </div>
            ) : (
              <div className="pg-info-text">
                <p>
                  PocketGames is an instant-play mobile puzzle arcade featuring
                  Water Sort and Block Blast—built for smooth, distraction-free
                  play on phones and desktops.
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
