import { useEffect } from 'react';

export function usePageTitle(title: string) {
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${title} — DeGame` : 'DeGame — The Premiere Night';
    return () => { document.title = prev; };
  }, [title]);
}
