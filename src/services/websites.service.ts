import { http } from '../core/http';
import type { SitesPage, NewSite, Site } from './types';
export const websitesService = {
  list({
    signal,
    search = '',
    page = 1,
    size = 30,
  }: { signal?: AbortSignal; search?: string; page?: number; size?: number } = {}) {
    return http.get<SitesPage>('sites', { query: { search, page, size }, signal });
  },
  create(site: NewSite, key: string) {
    return http.post<{ site: Site }>('sites', site, key);
  },
};
