import { useRef, useCallback } from 'react';

/**
 * A custom hook to handle infinite scrolling using IntersectionObserver
 * @param {Function} callback - Function to trigger when element is intersected
 * @param {boolean} hasMore - Check if there is more content to fetch
 * @param {boolean} loading - Loading state flag to prevent double queries
 */
export const useInfiniteScroll = (callback, hasMore, loading) => {
  const observer = useRef();

  const lastElementRef = useCallback((node) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore) {
        callback();
      }
    });

    if (node) observer.current.observe(node);
  }, [loading, hasMore, callback]);

  return lastElementRef;
};
