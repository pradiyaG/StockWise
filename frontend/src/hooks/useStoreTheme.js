import { useEffect } from 'react';

// Sets <html data-store="..."> so the CSS palette for that category applies.
export default function useStoreTheme(type) {
  useEffect(() => {
    const el = document.documentElement;
    if (type) el.setAttribute('data-store', type);
    else el.removeAttribute('data-store');
    return () => el.removeAttribute('data-store');
  }, [type]);
}
