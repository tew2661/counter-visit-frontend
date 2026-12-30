import { useState, useEffect } from 'react';

function currentTab() {
  const tab = window.location.hash.slice(1);
  return ['history', 'sites'].includes(tab) ? tab : 'overview';
}

export function useRoute() {
  const [tab, setTab] = useState(currentTab);
  useEffect(() => {
    function change() {
      setTab(currentTab());
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  return tab;
}
