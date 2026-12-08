 "use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import "./glass-feature-showcase.css";

type FeatureId = "handwritten" | "diagram";

const features = {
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
    image: "/images/glass-diagram-thumbnail.jpg",
    imageAlt: "Original hand-drawn glass door dimension sketch",
    label: "Glass Diagram",
    action: "Explore diagram recognition",
  },
};

const cardMotion = {
  initial: { opacity: 0, y: 22, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const },
};

export default function GlassFeatureShowcase() {
  const [active, setActive] = useState<FeatureId | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const selected = active ? features[active] : null;

  useEffect(() => {
    if (!active) {
      setIsPlaying(false);
      return;
    }
    setIsPlaying(true);
    const timeout = window.setTimeout(() => setIsPlaying(false), 4200);
    return () => window.clearTimeout(timeout);
  }, [active]);

  const restore = () => {
    setActive(null);
    setIsPlaying(false);
  };

  return (
    <section className="glass-showcase-wrap">
      <div className="glass-showcase" aria-label="AI glass manufacturing features">
        <div className="glass-showcase-grain" aria-hidden="true" />

        <header className="glass-showcase-heading">
          <motion.p
            className="glass-kicker"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            BUILT FOR GLASS MANUFACTURING
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08 }}
          >
            Transforming enquiries into
            <br />
            <span>digital orders.</span>
          </motion.h2>
        </header>

        <div className={`glass-stage ${active ? "is-active" : ""}`}>
          <AnimatePresence mode="wait" initial={false}>
            {!selected ? (
              <motion.div
                key="overview"
                className="glass-overview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <motion.button
                  className="feature-card feature-card-handwritten"
                  type="button"
                  onClick={() => setActive("handwritten")}
                  aria-label="Play Handwritten Image demonstration"
                  {...cardMotion}
                  whileHover={{ y: -7, scale: 1.025 }}
                  whileTap={{ scale: 0.985 }}
                >
                  <img src={features.handwritten.image} alt={features.handwritten.imageAlt} />
                  <span className="feature-card-shade" />
                  <span className="feature-card-caption">
                    <span className="feature-card-index">01 / AI ORDER CAPTURE</span>
                    <strong>Handwritten Image</strong>
                  </span>
                  <span className="feature-play" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="m9 6 10 6-10 6z" /></svg>
                  </span>
                </motion.button>

                <motion.button
                  className="feature-card feature-card-diagram"
                  type="button"
                  onClick={() => setActive("diagram")}
                  aria-label="Play Glass Diagram demonstration"
                  {...cardMotion}
                  transition={{ ...cardMotion.transition, delay: 0.12 }}
                  whileHover={{ y: -7, scale: 1.025 }}
                  whileTap={{ scale: 0.985 }}
                >
                  <img src={features.diagram.image} alt={features.diagram.imageAlt} />
                  <span className="feature-card-shade" />
                  <span className="feature-card-caption">
                    <span className="feature-card-index">02 / AI DRAWING RECOGNITION</span>
                    <strong>Glass Diagram</strong>
                  </span>
                  <span className="feature-play" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="m9 6 10 6-10 6z" /></svg>
                  </span>
                </motion.button>

                <motion.p
                  className="glass-overview-hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.55 }}
                >
                  Hover over a card, then select to explore
                  <span aria-hidden="true"> ↗</span>
                </motion.p>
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
                <motion.div
                  className="glass-demo-image"
                  layoutId={`feature-image-${selected.id}`}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                >
                  <img src={selected.image} alt={selected.imageAlt} />
                  <div className="glass-demo-image-label">{selected.label}</div>
                  {isPlaying && (
                    <motion.div
                      className="demo-progress"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 4.2, ease: "linear" }}
                    />
                  )}
                </motion.div>

                <motion.div
                  className="glass-demo-copy"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.55, delay: 0.12 }}
                >
                  <p className="glass-kicker">{selected.eyebrow}</p>
                  <h3>{selected.title}</h3>
                  <p className="glass-demo-description">{selected.description}</p>
                  <ul>
                    {selected.points.map((point, index) => (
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
                  <div className="glass-demo-actions">
                    <button className="glass-secondary-button" onClick={restore} type="button">
                      <span aria-hidden="true">←</span> View both features
                    </button>
                    <button
                      className="glass-text-button"
                      onClick={() => setActive(active === "handwritten" ? "diagram" : "handwritten")}
                      type="button"
                    >
                      {active === "handwritten" ? "View glass diagram" : "View handwritten image"}
                      <span aria-hidden="true"> ↗</span>
                    </button>
                  </div>
                  <p className="glass-demo-note">
                    {isPlaying ? "Previewing the selected workflow…" : "Preview complete · Explore another feature"}
                  </p>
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
