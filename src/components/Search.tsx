import { X } from 'lucide-react';
import type { InputHTMLAttributes } from 'react';
import type { useSearch } from '../hooks/useSearch';
import { Field } from './Field';
type Props = InputHTMLAttributes<HTMLInputElement> & {
  search: ReturnType<typeof useSearch>;
  label: string;
};
export function Search({ search, label, onKeyDown, ...input }: Props) {
  return (
    <Field
      type="search"
      hiddenLabel
      label={label}
      placeholder={label}
      value={search.draft}
      onCompositionStart={() => search.setComposing(true)}
      onCompositionEnd={() => search.setComposing(false)}
      onChange={(e) => search.setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter' && search.pending) {
          e.preventDefault();
          search.commit();
        } else onKeyDown?.(e);
      }}
      actions={
        search.draft && (
          <button
            aria-label="ล้างคำค้น"
            type="button"
            className="absolute right-2 grid size-7 place-items-center"
            onClick={() => search.setDraft('')}
          >
            <X />
          </button>
        )
      }
      {...input}
    />
  );
}
