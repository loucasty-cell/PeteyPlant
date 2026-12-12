import { useEffect, useState, type RefObject } from 'react';

export function useSceneVisibility(element: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  );

  useEffect(() => {
    const node = element.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting && entry.intersectionRatio >= 0.05);
    }, { threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [element]);

  useEffect(() => {
    const report = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', report);
    return () => document.removeEventListener('visibilitychange', report);
  }, []);

  return inView && pageVisible;
}
