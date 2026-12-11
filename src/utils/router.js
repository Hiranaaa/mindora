/**
 * MINDORA Hash-Based SPA Router
 * Supports route matching (#/games, #/multiplayer/lobby/:code, #/play/:slug)
 * and query parameters (#/games?category=logic).
 */

export function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const params = new URLSearchParams(queryPart || '');
  return { path, params, raw };
}

export function navigateTo(route) {
  const target = route.startsWith('#') ? route : `#${route}`;
  if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.location.hash = target;
}

export function matchRoute(path, routes) {
  for (const def of routes) {
    if (def.path === '*') {
      return { def, routeParams: {} };
    }

    const patternParts = def.path.split('/').filter(Boolean);
    const pathParts = path.split('/').filter(Boolean);

    if (patternParts.length !== pathParts.length) continue;

    const routeParams = {};
    let matched = true;

    for (let i = 0; i < patternParts.length; i += 1) {
      const p = patternParts[i];
      if (p.startsWith(':')) {
        routeParams[p.slice(1)] = decodeURIComponent(pathParts[i]);
      } else if (p !== pathParts[i]) {
        matched = false;
        break;
      }
    }

    if (matched) {
      return { def, routeParams };
    }
  }
  return null;
}
