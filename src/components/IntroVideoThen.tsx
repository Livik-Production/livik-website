"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useKeepViewOnResize } from "@/hooks/use-keep-view-on-resize";

/**
 * Plays an intro video once (muted, no controls) when it scrolls into view, then fades it out and
 * brings in the children. If the video cannot play, the children are shown straight away.
 */
export default function IntroVideoThen({ src, children }: { src: string; children: ReactNode }) {
  const [done, setDone] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const finish = useCallback(() => setDone(true), []);
  // True once the video has finished fading out; only then do the contents come in.
  const [showContent, setShowContent] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Keeps the page still for a reader below this block while it changes height (video to contents).
  useKeepViewOnResize(wrapRef);

  useEffect(() => {
    const video = ref.current;
    if (!inView || !video) return;
    video.muted = true;
    video.play().catch(finish);
  }, [inView, finish]);

  return (
    // Two steps once the video ends: it fades out slowly, then the contents fade in (and play their own
    // entrance animations) while the block eases from the video height to the contents height.
    // The dark background keeps the page from showing through between the two.
    <motion.div
      ref={wrapRef}
      className="grid overflow-hidden bg-black"
      initial={false}
      animate={{ height: showContent ? "auto" : "100svh" }}
      transition={{ duration: 1.1, ease: "easeInOut" }}
    >
      <AnimatePresence mode="wait" onExitComplete={() => setShowContent(true)}>
        {done ? (
          <motion.div
            key="content"
            style={{ gridArea: "1 / 1 / 2 / 2" }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.4, ease: "easeInOut" }}
          >
            {children}
          </motion.div>
        ) : (
          <motion.section
            key="video"
            style={{ gridArea: "1 / 1 / 2 / 2" }}
            className="flex min-h-[100svh] items-center justify-center bg-black px-4 py-6"
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 1.2, ease: "easeInOut" } }}
          >
            {/* The glow in the video runs up to its frame edge and would end in a hard rectangle; the mask
                fades the outer edges (only the glow, not the card) into the black background. */}
            <video
              ref={ref}
              className="pointer-events-none mx-auto block h-auto w-full max-w-[720px] [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent),linear-gradient(to_bottom,transparent,black_12%,black_85%,transparent)] [mask-composite:intersect] [-webkit-mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent),linear-gradient(to_bottom,transparent,black_12%,black_85%,transparent)] [-webkit-mask-composite:source-in]"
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
