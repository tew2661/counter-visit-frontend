import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useVirtualizer, useWindowVirtualizer } from '@tanstack/react-virtual';
const shortScreen = window.matchMedia('(max-height: 680px)');
function watchHeight(listener: () => void) {
  shortScreen.addEventListener('change', listener);
  return () => shortScreen.removeEventListener('change', listener);
}
interface Props<T> {
  fitted?: boolean;
  rows: T[];
  id: (row: T) => string;
  headings?: string[];
  className?: string;
  render: (row: T) => ReactNode;
  estimate?: number;
  logicalCount?: number;
  start?: number;
}
export function VirtualRows<T>({
  rows,
  fitted = false,
  id,
  headings,
  className = '',
  render,
  estimate = 55,
  logicalCount = rows.length,
  start = 0,
}: Props<T>) {
  const el = useRef<HTMLDivElement>(null);
  const short = useSyncExternalStore(watchHeight, () => shortScreen.matches);
  const useDocument = fitted && short;
  const [margin, setMargin] = useState(0);
  useLayoutEffect(() => {
    const node = el.current;
    if (!useDocument || !node) return;
    function measure() {
      if (node) setMargin(node.getBoundingClientRect().top + window.scrollY);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [useDocument]);
  const config = {
    count: rows.length,
    getItemKey: (i: number) => id(rows[i]),
    estimateSize: () => estimate,
    overscan: 4,
  };
  // TanStack owns the mutable measurement cache. This component is not memoized.
  // oxlint-disable-next-line react/incompatible-library
  const local = useVirtualizer({
    ...config,
    getScrollElement: () => el.current,
    enabled: !useDocument,
  });
  const page = useWindowVirtualizer({ ...config, scrollMargin: margin, enabled: useDocument });
  const list = useDocument ? page : local;
  const origin = useDocument ? margin : 0;
  const items = list.getVirtualItems();
  if (!headings)
    return (
      <div className={'scroll ' + className} ref={el} role="list">
        <div className="relative" style={{ height: list.getTotalSize() }}>
          {items.map((i) => (
            <div
              role="listitem"
              key={i.key}
              aria-posinset={i.index + start + 1}
              aria-setsize={logicalCount}
              ref={list.measureElement}
              data-index={i.index}
              className="absolute left-0 top-0 w-full"
              style={{ transform: 'translateY(' + (i.start - origin) + 'px)' }}
            >
              {render(rows[i.index])}
            </div>
          ))}
        </div>
      </div>
    );
  const before = (items[0]?.start ?? origin) - origin,
    after = list.getTotalSize() + origin - (items.at(-1)?.end ?? origin);
  return (
    <div ref={el} className={'scroll ' + className} tabIndex={0}>
      <table aria-rowcount={logicalCount + 1}>
        <thead className="sticky top-0 z-1">
          <tr aria-rowindex={1}>
            {headings.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {before > 0 && (
            <tr aria-hidden>
              <td colSpan={headings.length} style={{ height: before, padding: 0, border: 0 }} />
            </tr>
          )}
          {items.map((i) => (
            <tr
              key={i.key}
              data-index={i.index}
              ref={list.measureElement}
              aria-rowindex={i.index + start + 2}
            >
              {render(rows[i.index])}
            </tr>
          ))}
          {after > 0 && (
            <tr aria-hidden>
              <td colSpan={headings.length} style={{ height: after, padding: 0, border: 0 }} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
