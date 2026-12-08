"use client";

import { useEffect, type RefObject } from "react";

/**
 * Keeps the reader's view still when a block above them changes height.
 *
 * When the block grows or shrinks while the reader has already scrolled past it (to a section further
 * down, for example), everything below would jump. This moves the scroll position by the same amount
 * so the view stays put. A ResizeObserver runs before the frame is painted, so it also holds through
 * height animations. Nothing happens while the reader is looking at the block itself.
 *
 * If an enclosing element also uses this hook, only the outermost one adjusts the scroll, so the page
 * is never moved twice for one change.
 */
export function useKeepViewOnResize(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.keepView = "";
    let lastHeight = el.offsetHeight;
    const observer = new ResizeObserver(() => {
      const height = el.offsetHeight;
      const change = height - lastHeight;
      lastHeight = height;
      if (!change) return;
      if (el.parentElement?.closest("[data-keep-view]")) return;
      const navBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const bottomBefore = el.getBoundingClientRect().bottom - change;
      if (bottomBefore <= navBottom) window.scrollBy(0, change);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      delete el.dataset.keepView;
    };
  }, [ref]);
}
