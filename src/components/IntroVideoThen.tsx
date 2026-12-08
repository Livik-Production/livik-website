"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";

/**
 * Plays an intro video once (muted, no controls) when it scrolls into view, then fades it out and
 * brings in the children. If the video cannot play, the children are shown straight away.
 */
export default function IntroVideoThen({ src, children }: { src: string; children: ReactNode }) {
  const [done, setDone] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const finish = useCallback(() => setDone(true), []);
  const wrapRef = useRef<HTMLDivElement>(null);

  // This block changes height when the video gives way to the content, and again whenever the content
  // switches between its overview and a demo. If the reader has already scrolled past it (to the
  // Live Order Progress Tracking section, say), that change would push the page they are looking at
  // up or down. Move the scroll position by the same amount so the view stays put. A ResizeObserver
  // runs before the frame is painted, so this also holds through the height animation.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let lastHeight = wrap.offsetHeight;
    const observer = new ResizeObserver(() => {
      const height = wrap.offsetHeight;
      const change = height - lastHeight;
      lastHeight = height;
      if (!change) return;
      const navBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const bottomBefore = wrap.getBoundingClientRect().bottom - change;
      if (bottomBefore <= navBottom) window.scrollBy(0, change);
    });
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!inView || !video) return;
    video.muted = true;
    video.play().catch(finish);
  }, [inView, finish]);

  return (
    <motion.div
      ref={wrapRef}
      className="grid overflow-hidden"
      initial={false}
      animate={{ height: done ? "auto" : "100svh" }}
      transition={{ duration: 0.7, ease: "easeInOut" }}
    >
      <AnimatePresence mode="sync">
        {done ? (
          <div key="content" style={{ gridArea: "1 / 1 / 2 / 2" }}>
            {children}
          </div>
        ) : (
          <motion.section
            key="video"
            style={{ gridArea: "1 / 1 / 2 / 2" }}
            className="flex min-h-[100svh] items-center justify-center bg-black px-4 py-6"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: "easeInOut" }}
          >
            <video
              ref={ref}
              className="pointer-events-none mx-auto block h-auto w-full max-w-[720px] rounded-xl"
              src={src}
              width={1920}
              height={1080}
              muted
              playsInline
              preload="auto"
              onEnded={finish}
              onError={finish}
            />
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
