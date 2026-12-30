export interface Site {
  id: string;
  name: string;
  origin: string;
  pathPrefix: string;
  totalVisits: number;
  lastVisit: number | null;
}
export type NewSite = Pick<Site, 'name' | 'origin'>;
export interface Pagination {
  total: number;
  size: number;
  page: number;
  totalPages: number;
}
export interface SitesPage extends Pagination {
  sites: Site[];
  demo: boolean;
  origin: string;
  collectorOrigin: string;
  today: string;
}
export interface MetricsData {
  totalVisits: number;
  uniqueVisitors: number;
  returningVisitors: number;
  visitsPerVisitor: number;
}
export type Day = MetricsData & { date: string };
export interface Share {
  name: string;
  count: number;
  percentage: number;
}
export interface Report {
  summary: MetricsData;
  changes: Record<keyof MetricsData, number | null>;
  daily: Day[];
  devices: Share[];
  browsers: Share[];
}
export interface Visit {
  id: string;
  visitedAt: number;
  siteId: string;
  siteName: string;
  path: string;
  ip: string;
  device: string;
  browser: string;
}
export interface HistoryPage extends Pagination {
  rows: Visit[];
}
export interface Filters {
  site: string;
  siteName: string;
  from: string;
  to: string;
  device: string;
  browser: string;
}
export interface Paging {
  page: number;
  size: number;
}
export type Query = Record<string, string | number>;
