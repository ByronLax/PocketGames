import { useEffect } from 'react';
import { getGameBySlug } from './games/registry';
import { gamepadManager } from './sdk/gamepad';
import { ErrorBoundary } from './shell/ErrorBoundary';
import { GameHost } from './shell/GameHost';
import { HomeView } from './shell/HomeView';
import { useRouter } from './shell/router';

export function App() {
  const { route, goHome, goToGame } = useRouter();

  useEffect(() => {
    gamepadManager.init();
  }, []);

  if (route.view === 'play') {
    const game = getGameBySlug(route.slug);
    if (!game) {
      return (
        <div className="pg-error-fallback">
          <div className="pg-error-card">
            <div className="pg-error-icon" aria-hidden="true">
              ?
            </div>
            <h2>Game not found</h2>
            <p className="pg-error-msg">
              No game with slug "{route.slug}" is registered in PocketGames.
            </p>
            <div className="pg-error-actions">
              <button
                type="button"
                className="pg-btn pg-btn-primary"
                onClick={goHome}
              >
                Back to Arcade
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <ErrorBoundary
        key={game.slug}
        gameTitle={game.title}
        onBackHome={goHome}
      >
        <GameHost game={game} onBackHome={goHome} />
      </ErrorBoundary>
    );
  }

  return <HomeView onSelectGame={goToGame} />;
}

export default App;
