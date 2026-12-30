import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function SiteDialog({
  title,
  onClose,
  busy = false,
  children,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    // Close while still connected so the browser can restore focus to the opener.
    return () => element.close();
  }, []);

  return (
    <dialog
      className="ws-dialog"
      ref={dialog}
      aria-labelledby="ws-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="ws-heading">
        <h2 id="ws-title">{title}</h2>
        <button
          className="ws-close"
          type="button"
          aria-label="ปิด"
          disabled={busy}
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
