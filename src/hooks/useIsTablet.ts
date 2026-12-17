import { useEffect, useState } from 'react';

const TABLET_MEDIA_QUERY = '(max-width: 1024px)';

export function useIsTablet(): boolean {
  const [isTablet, setIsTablet] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(TABLET_MEDIA_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(TABLET_MEDIA_QUERY);
    setIsTablet(mql.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsTablet(e.matches);
    };

    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  return isTablet;
}
