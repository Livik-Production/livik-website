 "use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AiOrderPlacementDemo from "@/modules/Solutions/AiOrderPlacementDemo";
import { useKeepViewOnResize } from "@/hooks/use-keep-view-on-resize";
import "./glass-feature-showcase.css";

export type FeatureId = "handwritten" | "diagram";

export const features = {
  handwritten: {
    id: "handwritten" as const,
    eyebrow: "AI ORDER CAPTURE · 01",
    title: "From handwritten notes to ready-to-review orders.",
    description:
      "Turn customer enquiry sheets into structured digital order details without retyping every measurement.",
    points: [
      "Read handwritten glass dimensions",
      "Identify thickness, finish and quantities",
      "Create a structured enquiry for review",
    ],
    full: {
      title: "Convert Handwritten Orders into Digital Orders",
      lead: "Stop manually entering glass dimensions from handwritten customer enquiry sheets.",
      description:
        "Upload or capture a photo of a handwritten glass size sheet. AI extracts dimensions, thickness and quantities into digital order details for review.",
      points: [
        "Capture handwritten glass size sheets.",
        "Extract glass dimensions, thickness and quantities.",
        "Reduce repetitive manual data entry.",
        "Create structured customer enquiries and orders.",
        "Review and confirm extracted information before processing.",
      ],
      note: "Spend less time entering data and more time serving your customers.",
    },
    image: "/images/glass-handwritten-order-thumbnail.png",
    imageAlt: "Original handwritten glass size enquiry sheet",
    label: "Handwritten Image",
    action: "Explore handwritten order capture",
  },
  diagram: {
    id: "diagram" as const,
    eyebrow: "AI DRAWING RECOGNITION · 02",
    title: "Make sense of glass sketches and dimensions.",
    description:
      "Use a customer’s glass drawing as the starting point for capturing key measurements and design details.",
    points: [
      "Read dimensions from glass sketches",
      "Recognise key sections and annotations",
      "Prepare details for confirmation",
    ],
    full: {
      title: "Convert Glass Drawings into Digital Orders",
      lead: "Turn glass sketches and technical drawings into structured order data.",
      description:
        "Upload a glass diagram or door sketch. AI extracts dimensions and relevant specifications, turning visual details into structured digital order data for review.",
      points: [
        "Upload a glass diagram, sketch or technical drawing.",
        "Extract glass dimensions and relevant specifications.",
        "Convert visual measurements into structured order data.",
        "Reduce manual transcription from drawings.",
        "Review extracted details before creating the work order.",
      ],
      note: "Turn drawing specifications into reviewable digital orders with less manual entry.",
    },
    image: "/images/glass-diagram-thumbnail.jpg",
    imageAlt: "Original hand-drawn glass door dimension sketch",
    label: "Glass Diagram",
    action: "Explore diagram recognition",
  },
};

// Text of the AI-Powered Features section for a card, always shown beside it.
function FeatureInfo({ id }: { id: FeatureId }) {
  const { full } = features[id];
  return (
    <motion.div
      className={`feature-info feature-info-${id}`}
      initial={{ opacity: 0, x: id === "handwritten" ? -16 : 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{
        duration: 0.5,
        delay: id === "handwritten" ? 0.24 : 0.38,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <h3>{full.title}</h3>
      <p className="glass-demo-lead">{full.lead}</p>
      <p className="glass-demo-description">{full.description}</p>
      <ul>
        {full.points.map((point) => (
          <li key={point}>
            <span className="glass-check">✓</span>
            {point}
          </li>
        ))}
      </ul>
      <p className="glass-demo-callout">{full.note}</p>
    </motion.div>
  );
}

// The order animation of the AI-Powered Features section; it can be replayed once it has finished.
export function FeatureDemo({
  id,
  onComplete: onFinished,
}: {
  id: FeatureId;
  onComplete?: () => void;
}) {
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);
  const onComplete = useCallback(() => {
    setDone(true);
    onFinished?.();
  }, [onFinished]);
  return (
    <div className="glass-demo-player">
      <AiOrderPlacementDemo
        key={run}
        uploadType={id === "handwritten" ? "image" : "diagram"}
        autoplay={!done}
        fillHeight={done}
        onComplete={onComplete}
      />
      {done && (
        <button
          className="glass-replay"
          type="button"
          aria-label="Play the order animation again"
          onClick={() => {
            setDone(false);
            setRun((current) => current + 1);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 10 6-10 6z" /></svg>
        </button>
      )}
    </div>
  );
}

const cardMotion = {
  initial: { opacity: 0, y: 22, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { duration: 0.7, delay: 0.16, ease: [0.22, 1, 0.36, 1] as const },
};

export default function GlassFeatureShowcase() {
  const [active, setActive] = useState<FeatureId | null>(null);

  const selected = active ? features[active] : null;

  const restore = () => setActive(null);

  // On phones the cards are stacked, so the second one sits far down the page. Opening it swaps the
  // tall overview for the shorter demo, which would leave the view below the section; bring the
  // top of the stage back under the sticky navbar so the demo plays in view, as the first one does.
  const stageRef = useRef<HTMLDivElement>(null);
  // The section changes height when it switches between the two cards and a demo (a demo that finishes
  // brings the cards back). Keep the page still for a reader who has scrolled further down meanwhile.
  const sectionRef = useRef<HTMLElement>(null);
  useKeepViewOnResize(sectionRef);
  const open = (id: FeatureId) => {
    setActive(id);
    const stage = stageRef.current;
    if (!stage) return;
    const navBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    const top = stage.getBoundingClientRect().top;
    if (top < navBottom) {
      window.scrollTo({ top: window.scrollY + top - navBottom - 12, behavior: "smooth" });
    }
  };

  return (
    <section ref={sectionRef} className="glass-showcase-wrap glass-showcase-wrap-animated">
      <motion.div
        className="glass-showcase-wrap-background"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
      <div className="glass-showcase glass-showcase-animated-background" aria-label="AI glass manufacturing features">
        <motion.div
          className="glass-showcase-background"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
        <div className="glass-showcase-grain" aria-hidden="true" />

        <header className="glass-showcase-heading">
          <motion.p
            className="glass-kicker"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
          >
            AI-Powered Features for
            <br />
            <span className="heading-gradient">
              Modern Glass Manufacturers
            </span>
          </motion.h2>
        </header>

        <div ref={stageRef} className={`glass-stage ${active ? "is-active" : ""}`}>
          <AnimatePresence mode="wait">
            {!selected ? (
              <motion.div
                key="overview"
                className="glass-overview"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <motion.button
                  className="feature-card feature-card-handwritten"
                  type="button"
                  onClick={() => open("handwritten")}
                  aria-label="Play Handwritten Image demonstration"
                  {...cardMotion}
                  whileHover={{ y: -7, scale: 1.025 }}
                  whileTap={{ scale: 0.985 }}
                >
                  <img src={features.handwritten.image} alt={features.handwritten.imageAlt} />
                  <span className="feature-card-shade" />
                  <span className="feature-card-caption">
                    <strong>Handwriting Recognition</strong>
                  </span>
                  <span className="feature-play" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="m9 6 10 6-10 6z" /></svg>
                  </span>
                </motion.button>
                <FeatureInfo id="handwritten" />

                <motion.button
                  className="feature-card feature-card-diagram"
                  type="button"
                  onClick={() => open("diagram")}
                  aria-label="Play Glass Diagram demonstration"
                  {...cardMotion}
                  transition={{ ...cardMotion.transition, delay: 0.3 }}
                  whileHover={{ y: -7, scale: 1.025 }}
                  whileTap={{ scale: 0.985 }}
                >
                  <img src={features.diagram.image} alt={features.diagram.imageAlt} />
                  <span className="feature-card-shade" />
                  <span className="feature-card-caption">
                    <strong>Drawing Recognition</strong>
                  </span>
                  <span className="feature-play" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="m9 6 10 6-10 6z" /></svg>
                  </span>
                </motion.button>
                <FeatureInfo id="diagram" />

              
              </motion.div>
            ) : (
              <motion.div
                key={selected.id}
                className="glass-demo-view"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <FeatureDemo key={selected.id} id={selected.id} onComplete={restore} />

                <motion.div
                  className="glass-demo-copy"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.55, delay: 0.12 }}
                >
                  <p className="glass-kicker">{selected.eyebrow}</p>
                  <h3>{selected.full.title}</h3>
                  <p className="glass-demo-lead">{selected.full.lead}</p>
                  <p className="glass-demo-description">{selected.full.description}</p>
                  <ul>
                    {selected.full.points.map((point, index) => (
                      <motion.li
                        key={point}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.25 + index * 0.1 }}
                      >
                        <span className="glass-check">✓</span>
                        {point}
                      </motion.li>
                    ))}
                  </ul>
                  <p className="glass-demo-callout">{selected.full.note}</p>
                  <div className="glass-demo-actions">
                    <button className="glass-secondary-button" onClick={restore} type="button">
                      <span aria-hidden="true">←</span> Back
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="glass-showcase-footer">
          <span>AI-POWERED WORKFLOWS</span>
          <span>LESS MANUAL ENTRY. MORE CONTROL.</span>
        </footer>
      </div>
    </section>
  );
}
