import { useCallback, useState, useEffect, useRef, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
interface Props {
  label: string;
  content: ReactNode;
  extra?: string;
  disabled?: boolean;
  children: (close: () => void) => ReactNode;
}
export function Popup({ label, content, extra = '', children, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const close = useCallback(() => {
    setOpen(false);
    trigger?.focus();
  }, [trigger]);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open, close]);
  return (
    <div ref={root} className={'popup ' + extra}>
      <button
        ref={setTrigger}
        type="button"
        className="btn drop"
        disabled={disabled}
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen(!open)}
      >
        {content}
        <ChevronDown className="down" />
      </button>
      {open && <div className="floating panel">{children(close)}</div>}
    </div>
  );
}
