import { useCallback, useEffect, useState } from 'react';

export type Route =
  | { view: 'home' }
  | { view: 'play'; slug: string };

export function parseRoute(pathname: string): Route {
  const match = pathname.match(/^\/play\/([^/]+)\/?$/);
  if (match && match[1]) {
    return { view: 'play', slug: decodeURIComponent(match[1]) };
  }
  return { view: 'home' };
}

export function useRouter() {
  const [route, setRoute] = useState<Route>(() =>
    parseRoute(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    setRoute(parseRoute(path));
  }, []);

  const goHome = useCallback(() => navigate('/'), [navigate]);
  const goToGame = useCallback(
    (slug: string) => navigate(`/play/${encodeURIComponent(slug)}`),
    [navigate]
  );

  return { route, navigate, goHome, goToGame };
}
