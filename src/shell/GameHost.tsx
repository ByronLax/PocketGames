import { useEffect, useRef, useState } from 'react';
import {
  createGameSdk,
  type GameModule,
  type GameRegistryEntry,
  type GameSdk,
} from '../sdk/gameSdk';

interface GameHostProps {
  game: GameRegistryEntry;
  onBackHome: () => void;
}

export function GameHost({ game, onBackHome }: GameHostProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sdkRef = useRef<GameSdk | null>(null);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    let cancelled = false;
    let mountedModule: GameModule | null = null;

    const sdk = createGameSdk(game.slug, {
      onExit: onBackHome,
    });
    sdkRef.current = sdk;

    setScore(0);
    setBestScore(sdk.getBestScore());
    setMuted(sdk.isMuted());
    setPaused(false);
    setLoading(true);
    setLoadError(null);

    const unsubReady = sdk.on('ready', () => {
      if (!cancelled) setLoading(false);
    });
    const unsubScore = sdk.on('score', (payload) => {
      if (!cancelled) {
        setScore(payload.score);
        setBestScore(payload.bestScore);
      }
    });
    const unsubGameOver = sdk.on('gameOver', (payload) => {
      if (!cancelled) {
        setScore(payload.score);
        setBestScore(payload.bestScore);
      }
    });
    const unsubMute = sdk.on('mute', (payload) => {
      if (!cancelled) setMuted(payload.muted);
    });
    const unsubPause = sdk.on('pause', (payload) => {
      if (!cancelled) setPaused(payload.paused);
    });

    const handleVisibilityChange = () => {
      if (document.hidden) {
        sdk.setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Android hardware/gesture back button hook (dispatch 'pocketgames:back' from Capacitor/WebView)
    const handleNativeBack = (ev: Event) => {
      if (cancelled) return;
      if (sdk.handleBack?.()) {
        ev.preventDefault();
        return;
      }
      ev.preventDefault();
      onBackHome();
    };
    window.addEventListener('pocketgames:back', handleNativeBack);

    game
      .load()
      .then((mod) => {
        if (cancelled) return;
        mountedModule = mod;
        container.innerHTML = '';
        mod.mount(container, sdk);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load game module.';
        setLoadError(message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pocketgames:back', handleNativeBack);
      unsubReady();
      unsubScore();
      unsubGameOver();
      unsubMute();
      unsubPause();

      if (mountedModule) {
        try {
          mountedModule.unmount();
        } catch (err) {
          console.error(`[PocketGames] unmount error for ${game.slug}:`, err);
        }
      }
      sdk.destroy();
      sdkRef.current = null;
      container.innerHTML = '';
    };
  }, [game]);

  if (loadError) {
    throw new Error(loadError);
  }

  const toggleMute = () => {
    const sdk = sdkRef.current;
    if (!sdk) return;
    sdk.setMuted(!sdk.isMuted());
  };

  const handleRestart = () => {
    const sdk = sdkRef.current;
    if (!sdk) return;
    sdk.setPaused(false);
    sdk.requestRestart();
  };

  const handleResume = () => {
    sdkRef.current?.setPaused(false);
  };

  const scoreLabel = game.scoreUnit ? `${game.scoreUnit} ${score || 1}` : score.toLocaleString();
  const bestLabel = game.scoreUnit
    ? `${game.scoreUnit} ${Math.max(1, bestScore)}`
    : bestScore.toLocaleString();

  return (
    <div
      className={`pg-host${game.customChrome ? ' pg-host-custom' : ''}`}
      style={{ '--game-accent': game.accent } as React.CSSProperties}
    >
      {!game.customChrome && (
        <header className="pg-hud">
          <div className="pg-hud-left">
            <button
              type="button"
              className="pg-icon-btn"
              onClick={onBackHome}
              aria-label="Back to arcade"
              title="Back to arcade"
            >
              ←
            </button>
            <span className="pg-hud-title">{game.title}</span>
          </div>

          <div className="pg-hud-stats" aria-live="polite">
            <div className="pg-stat-pill">
              <span className="pg-stat-label">
                {game.scoreUnit ? 'Current' : 'Score'}
              </span>
              <strong className="pg-stat-val">{scoreLabel}</strong>
            </div>
            <div className="pg-stat-pill">
              <span className="pg-stat-label">Best</span>
              <strong className="pg-stat-val">{bestLabel}</strong>
            </div>
          </div>

          <div className="pg-hud-actions">
            <button
              type="button"
              className="pg-icon-btn"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
            <button
              type="button"
              className="pg-icon-btn"
              onClick={handleRestart}
              aria-label="Restart game"
              title="Restart game"
            >
              ↻
            </button>
          </div>
        </header>
      )}

      <div className="pg-stage-wrap">
        <div ref={stageRef} className="pg-stage" />

        {loading && (
          <div className="pg-overlay" aria-busy="true">
            <div className="pg-overlay-card">
              <div className="pg-spinner" />
              <p>Loading {game.title}…</p>
            </div>
          </div>
        )}

        {paused && !loading && (
          <div className="pg-overlay" role="dialog" aria-label="Game paused">
            <div className="pg-overlay-card">
              <h2>Paused</h2>
              <p className="pg-overlay-sub">
                Game paused while tab was inactive.
              </p>
              <div className="pg-overlay-actions">
                <button
                  type="button"
                  className="pg-btn pg-btn-primary"
                  onClick={handleResume}
                >
                  Resume
                </button>
                <button
                  type="button"
                  className="pg-btn pg-btn-secondary"
                  onClick={onBackHome}
                >
                  Arcade Home
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
