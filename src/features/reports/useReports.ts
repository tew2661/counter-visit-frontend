import type { Paging, Query, Filters } from '../../services/types';
import { messageOf } from '../../core/http';
import { useCallback, useMemo, useState } from 'react';
import { useRead } from '../../hooks/useRead';
import { reportsService } from '../../services/reports.service';
import { downloadBlob } from '../../utils/download';

export function useReports({
  overview,
  filters,
  hasSites,
}: {
  overview: boolean;
  filters: Filters;
  hasSites: boolean;
}) {
  const [paging, setPaging] = useState({ page: 1, size: 20 });
  const [revision, setRevision] = useState(0);
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);
  const { site, from, to, device, browser } = filters;
  const query = useMemo<Query>(
    () => ({ site, from, to, ...(!overview ? { device, browser } : {}) }),
    [site, from, to, overview, device, browser],
  );
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [report, history] = await Promise.all([
        overview ? reportsService.summary(query, signal) : null,
        reportsService.history(query, overview ? { page: 1, size: 5 } : paging, signal),
      ]);
      return { report, history, updated: Date.now() };
    },
    [overview, query, paging],
  );
  const { loading, error, data } = useRead(JSON.stringify(query), load, hasSites, revision);

  async function download() {
    setExporting(true);
    setExportError('');
    try {
      const csv = await reportsService.exportCsv(query);
      downloadBlob(csv, 'visits-' + from + '-' + to + '.csv');
    } catch (e) {
      setExportError(messageOf(e));
    } finally {
      setExporting(false);
    }
  }
  function changePage(next?: Paging) {
    setPaging(
      (current) => next ?? (current.page === 1 ? current : { page: 1, size: current.size }),
    );
  }
  function refresh() {
    setRevision((n) => n + 1);
    setExportError('');
  }
  return { data, error: error || exportError, loading, exporting, download, changePage, refresh };
}
