import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Fragment, useLayoutEffect, useRef } from 'react';
import { Picker } from './Picker';
import type { Pagination, Paging } from '../services/types';
import { number } from '../utils/format';
export function Pager({ info, onPage }: { info: Pagination; onPage: (p: Paging) => void }) {
  const { page, totalPages, size, total } = info;
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);
  const current = useRef<HTMLButtonElement>(null);
  const pending = useRef<{ arrow: HTMLButtonElement; target: number } | null>(null);
  function go(target: number, arrow?: HTMLButtonElement) {
    pending.current = arrow && arrow === document.activeElement ? { arrow, target } : null;
    onPage({ page: target, size });
  }
  useLayoutEffect(() => {
    // Only move focus when the completed request disabled the initiating arrow.
    const move = pending.current;
    pending.current = null;
    if (move?.target !== page || !move.arrow.disabled) return;
    if (document.activeElement === move.arrow || document.activeElement === document.body) {
      current.current?.focus();
    }
  }, [page, size, totalPages]);
  return (
    <div className="pager">
      <span role="status">
        แสดง {number((page - 1) * size + 1)}–{number(Math.min(page * size, total))} จาก{' '}
        {number(total)}
      </span>
      <Picker
        label="จำนวนแถวต่อหน้า"
        value={String(size)}
        extra="page-size"
        options={[10, 20, 25, 30, 50, 100].map((n) => [String(n), n + ' แถว'])}
        onChange={(n) => onPage({ page: 1, size: Number(n) })}
      />
      <div className="flex items-center gap-1">
        <button
          className="btn"
          aria-label="หน้าก่อน"
          disabled={page <= 1}
          onClick={(event) => go(page - 1, event.currentTarget)}
        >
          <ChevronLeft />
        </button>
        {pages.map((n, i) => (
          <Fragment key={n}>
            {i > 0 && pages[i - 1] + 1 < n && '…'}
            <button
              ref={page === n ? current : undefined}
              className="btn"
              aria-current={page === n ? 'page' : undefined}
              aria-label={'หน้า ' + n}
              onClick={() => go(n)}
            >
              {n}
            </button>
          </Fragment>
        ))}
        <button
          className="btn"
          aria-label="หน้าถัดไป"
          disabled={page >= totalPages}
          onClick={(event) => go(page + 1, event.currentTarget)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
