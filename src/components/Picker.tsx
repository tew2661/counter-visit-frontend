import { useEffect, useId, useRef, useState } from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useSearch } from '../hooks/useSearch';
import { websitesService } from '../services/websites.service';
import { messageOf } from '../core/http';
import { Search } from './Search';
import { Popup } from './Popup';

type Option = readonly [string, string];
interface Props {
  label: string;
  value: string;
  selectedName?: string;
  Icon?: LucideIcon;
  extra?: string;
  options: Option[];
  onChange: (id: string, name: string) => void;
  remoteSites?: boolean;
  disabled?: boolean;
}
export function Picker(props: Props) {
  const { Icon, extra, label, value, selectedName, options, disabled } = props;
  const selected = options.find((o) => o[0] === value)?.[1] || selectedName || value;
  return (
    <Popup
      label={label + ' ' + selected}
      content={
        <>
          {Icon && <Icon />}
          <span>{selected}</span>
        </>
      }
      extra={extra}
      disabled={disabled}
    >
      {(close) => <Menu {...props} close={close} />}
    </Popup>
  );
}
function Menu(props: Props & { close: () => void }) {
  const search = useSearch(props.remoteSites ? 1000 : 0);
  const [active, setActive] = useState(0);
  const id = useId();
  const searchRef = useRef<HTMLDivElement>(null);
  const keys = useRef<(key: string) => void>(() => {});
  const [target, setTarget] = useState<string>();
  useEffect(() => {
    searchRef.current?.querySelector('input')?.focus();
  }, []);
  return (
    <div className="picker-menu" ref={searchRef}>
      <Search
        label={'ค้นหา' + props.label}
        search={search}
        role="combobox"
        aria-expanded
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={target}
        onKeyDown={(e) => {
          if (['ArrowDown', 'ArrowUp', 'Enter', 'Home', 'End'].includes(e.key)) {
            e.preventDefault();
            if (!search.pending) keys.current(e.key);
          }
        }}
      />
      {search.pending ? (
        <p role="status" className="p-3 text-sm">
          กำลังค้นหา…
        </p>
      ) : (
        <Options
          key={search.query}
          id={id}
          {...props}
          query={search.query}
          active={active}
          setActive={setActive}
          updateTarget={setTarget}
          keys={keys}
        />
      )}
    </div>
  );
}
const PAGE = 30;
interface OptionsProps extends Props {
  id: string;
  query: string;
  close: () => void;
  active: number;
  setActive: (index: number) => void;
  keys: React.RefObject<(key: string) => void>;
  updateTarget: (id?: string) => void;
}
function Options({
  options,
  query,
  id,
  remoteSites,
  active,
  setActive,
  value,
  onChange,
  close,
  keys,
  updateTarget,
}: OptionsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [total, setTotal] = useState<number>();
  const [pages, setPages] = useState(new Map<number, Option[]>());
  const [failure, setFailure] = useState('');
  const local = options.filter((o) => o[1].toLowerCase().includes(query.toLowerCase()));
  const count = remoteSites ? (total ?? 0) + 1 : local.length;
  // The virtualizer maintains its own measured state and must not be memoized.
  // oxlint-disable-next-line react/incompatible-library
  const list = useVirtualizer({
    count,
    getScrollElement: () => ref.current,
    estimateSize: () => 44,
    overscan: 3,
  });
  const items = list.getVirtualItems();
  const pageOf = (i: number) => Math.floor((i - 1) / PAGE) + 1;
  const missing = remoteSites
    ? total === undefined
      ? 1
      : items.map((item) => pageOf(item.index)).find((p) => p > 0 && !pages.has(p))
    : undefined;
  const [loading, setLoading] = useState<number>();
  useEffect(() => {
    setActive(query && remoteSites ? 1 : 0);
  }, [query, remoteSites, setActive]);
  useEffect(() => {
    if (missing && !loading && !failure) setLoading(missing);
  }, [missing, loading, failure]);
  useEffect(() => {
    if (!loading) return;
    const abort = new AbortController();
    websitesService
      .list({ page: loading, size: PAGE, search: query, signal: abort.signal })
      .then((data) => {
        if (abort.signal.aborted) return;
        if (data.page !== loading || (!data.sites.length && data.total > 0)) throw new Error();
        setTotal(data.total);
        setPages((cache) => {
          const next = new Map(cache);
          next.set(
            loading,
            data.sites.map((site) => [site.id, site.name]),
          );
          if (next.size > 3) {
            const farthest = [...next.keys()].sort(
              (a, b) => Math.abs(b - loading) - Math.abs(a - loading),
            )[0];
            next.delete(farthest);
          }
          return next;
        });
      })
      .catch((e) => {
        if (!abort.signal.aborted) setFailure(messageOf(e));
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(undefined);
      });
    return () => abort.abort();
  }, [loading, query]);
  const option = (i: number) =>
    !remoteSites ? local[i] : i === 0 ? options[0] : pages.get(pageOf(i))?.[(i - 1) % PAGE];
  function select(row: Option) {
    onChange(row[0], row[1]);
    close();
  }
  const mounted = items.some((item) => item.index === active) && !!option(active);
  useEffect(() => {
    updateTarget(mounted ? id + '-' + active : undefined);
  }, [active, id, mounted, updateTarget]);
  useEffect(() => {
    keys.current = (key) => {
      if (!count) return;
      if (key === 'Enter') {
        const row = option(active);
        if (mounted && row) select(row);
        return;
      }
      const target =
        key === 'End'
          ? count - 1
          : key === 'Home'
            ? 0
            : Math.min(count - 1, Math.max(0, active + (key === 'ArrowDown' ? 1 : -1)));
      setActive(target);
      list.scrollToIndex(target, { align: 'auto' });
    };
  });
  return (
    <>
      <div
        className="max-h-56 overflow-auto"
        ref={ref}
        id={id}
        role="listbox"
        aria-busy={!!loading}
      >
        <div className="relative" style={{ height: list.getTotalSize() }}>
          {items.map((item) => {
            const row = option(item.index);
            if (!row) return null;
            return (
              <button
                key={row[0]}
                tabIndex={-1}
                id={id + '-' + item.index}
                role="option"
                type="button"
                aria-selected={row[0] === value}
                aria-posinset={item.index + 1}
                aria-setsize={count}
                className={
                  'option absolute left-0 top-0 h-11 ' +
                  (row[0] === value ? 'chosen ' : '') +
                  (item.index === active ? 'active-option' : '')
                }
                style={{ transform: 'translateY(' + item.start + 'px)' }}
                onClick={() => select(row)}
              >
                <span className="truncate">{row[1]}</span>
                {row[0] === value && <Check />}
              </button>
            );
          })}
        </div>
      </div>
      {failure ? (
        <button className="link p-2" type="button" onClick={() => setFailure('')}>
          {failure} ลองอีกครั้ง
        </button>
      ) : loading ? (
        <p role="status" className="p-2 text-sm">
          กำลังโหลด…
        </p>
      ) : (
        (!count || (remoteSites && total === 0)) && <p className="p-3 text-sm">ไม่พบตัวเลือก</p>
      )}
    </>
  );
}
