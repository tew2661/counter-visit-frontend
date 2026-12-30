import { useEffect, useState } from 'react';
import { normalize } from '../utils/forms';

export function useSearch(delay = 1000) {
  const [draft, updateDraft] = useState('');
  const [query, setQuery] = useState('');
  const [composing, setComposing] = useState(false);
  useEffect(() => {
    if (composing || normalize(draft) === query) return;

    const timer = setTimeout(() => setQuery(normalize(draft)), delay);
    return () => clearTimeout(timer);
  }, [draft, query, composing, delay]);
  function setDraft(value: string) {
    updateDraft(value);
    if (!normalize(value)) setQuery('');
  }
  return {
    draft,
    query,
    setDraft,
    setComposing,
    pending: normalize(draft) !== query,
    commit: () => {
      if (!composing) setQuery(normalize(draft));
    },
  };
}
