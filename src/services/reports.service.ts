import { http } from '../core/http';
import type { HistoryPage, Report, Query, Paging } from './types';
export const reportsService = {
  summary(query: Query, signal: AbortSignal) {
    return http.get<Report>('report', { query, signal });
  },
  history(filters: Query, { page, size }: Paging, signal: AbortSignal) {
    return http.get<HistoryPage>('history', { query: { ...filters, page, size }, signal });
  },
  exportCsv(query: Query) {
    return http.get<Blob>('export.csv', { query, blob: true });
  },
};
