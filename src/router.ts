/**
 * Hash routes (#/job/abc) so the app works on GitHub Pages and offline with
 * no server rewrites.
 */
export type Route =
  | { name: 'jobs' }
  | { name: 'job'; jobId: string }
  | { name: 'plan'; jobId: string; view?: PlanTab }
  | { name: 'survey'; jobId: string }
  | { name: 'takeoff'; jobId: string }
  /** Parts to order: a job's list, or with no job the running list. */
  | { name: 'parts'; jobId?: string }
  | { name: 'punch'; jobId: string }
  /** The job's drawings; with a sheet code (P-1, E-2…), that sheet. */
  | { name: 'drawings'; jobId: string; sheet?: string }
  | { name: 'wall'; jobId: string; wallId: string; tab?: WallTab }
  /** Settings (Dec 11), kept on this phone; with a page, that page (the title block). */
  | { name: 'settings'; page?: 'title-block' | 'paper' | 'weights' | 'bath' | 'objects' }
  | { name: 'notFound' };

/** The floor plan's views, for a link that opens one. */
export type PlanTab = 'existing' | 'demo' | 'framing' | 'design';

/** A wall's views (Dec 5): Existing, Demo, Framing, and Design, which is the vanity or the tile drawing. */
/** 'design': a wall with no vanity or tile layout (owner, Dec 7): what stays from Existing, plus what's added. */
/** 'zone': the vanity zone detail (Dec 22, docs/details-plan.md); 'valve': the shower valve wall detail (Dec 24). */
export type WallTab = 'existing' | 'demo' | 'framing' | 'design' | 'vanity' | 'tile' | 'zone' | 'valve';

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/';
  if (path === '/' || path === '') return { name: 'jobs' };
  if (/^\/parts\/?$/.test(path)) return { name: 'parts' };
  const st = /^\/settings(?:\/(title-block|paper|weights|bath|objects))?\/?$/.exec(path);
  if (st) return st[1] ? { name: 'settings', page: st[1] as 'title-block' | 'paper' | 'weights' | 'bath' | 'objects' } : { name: 'settings' };
  const w = /^\/job\/([^/]+)\/wall\/([^/]+)(?:\/(existing|demo|framing|design|vanity|tile|zone|valve))?\/?$/.exec(path);
  if (w) {
    const r: Route = { name: 'wall', jobId: decodeURIComponent(w[1]!), wallId: decodeURIComponent(w[2]!) };
    if (w[3]) r.tab = w[3] as WallTab;
    return r;
  }
  const dw = /^\/job\/([^/]+)\/drawings(?:\/([^/]+))?\/?$/.exec(path);
  if (dw) {
    const r: Route = { name: 'drawings', jobId: decodeURIComponent(dw[1]!) };
    if (dw[2]) r.sheet = decodeURIComponent(dw[2]);
    return r;
  }
  const pv = /^\/job\/([^/]+)\/plan\/(existing|demo|framing|design)\/?$/.exec(path);
  if (pv) return { name: 'plan', jobId: decodeURIComponent(pv[1]!), view: pv[2] as PlanTab };
  const m = /^\/job\/([^/]+)(?:\/(plan|survey|takeoff|parts|punch))?\/?$/.exec(path);
  if (m) return { name: (m[2] as 'plan' | 'survey' | 'takeoff' | 'parts' | 'punch' | undefined) ?? 'job', jobId: decodeURIComponent(m[1]!) };
  return { name: 'notFound' };
}

export function href(route: Route): string {
  switch (route.name) {
    case 'jobs':
      return '#/';
    case 'job':
      return `#/job/${encodeURIComponent(route.jobId)}`;
    case 'plan':
      return `#/job/${encodeURIComponent(route.jobId)}/plan${route.view ? '/' + route.view : ''}`;
    case 'survey':
      return `#/job/${encodeURIComponent(route.jobId)}/survey`;
    case 'takeoff':
      return `#/job/${encodeURIComponent(route.jobId)}/takeoff`;
    case 'parts':
      return route.jobId ? `#/job/${encodeURIComponent(route.jobId)}/parts` : '#/parts';
    case 'drawings':
      return `#/job/${encodeURIComponent(route.jobId)}/drawings${route.sheet ? '/' + encodeURIComponent(route.sheet) : ''}`;
    case 'punch':
      return `#/job/${encodeURIComponent(route.jobId)}/punch`;
    case 'wall':
      return `#/job/${encodeURIComponent(route.jobId)}/wall/${encodeURIComponent(route.wallId)}${route.tab ? '/' + route.tab : ''}`;
    case 'settings':
      return route.page ? `#/settings/${route.page}` : '#/settings';
    default:
      return '#/';
  }
}

export function go(route: Route): void {
  location.hash = href(route);
}
