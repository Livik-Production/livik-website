"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FeatureDemo, features, type FeatureId } from "./GlassFeatureShowcase";
import "./glass-feature-showcase.css";

// Left card first, right card second.
const ORDER: FeatureId[] = ["handwritten", "diagram"];

function FullDetails({ id }: { id: FeatureId }) {
  const { eyebrow, full } = features[id];
  return (
    <>
      <p className="glass-kicker">{eyebrow}</p>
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
    </>
  );
}

export default function GlassFeatureShowcaseSplit() {
  const [hovered, setHovered] = useState<FeatureId | null>(null);
  const [playing, setPlaying] = useState<FeatureId | null>(null);

  const close = () => {
    setPlaying(null);
    setHovered(null);
  };

  return (
    <section className="glass-showcase-wrap">
      <div className="glass-showcase" aria-label="AI glass order demonstrations">
        <div className="glass-showcase-grain" aria-hidden="true" />

        {/* 
        <header className="glass-showcase-heading">
          <p className="glass-kicker">BUILT FOR GLASS MANUFACTURING</p>
          <h2>
            Transforming enquiries into
            <br />
            <span>digital orders.</span>
          </h2>
        </header>
        */}

        <div className="glass-stage">
          {playing ? (
            // the animation stays on its card's side, the details take the other side
            <div key={playing} className={`split-play split-play-${playing}`}>
              <FeatureDemo id={playing} />
              <motion.div
                className="split-details"
                initial={{ opacity: 0, x: playing === "handwritten" ? 60 : -60 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              >
                <FullDetails id={playing} />
                <button className="glass-secondary-button" type="button" onClick={close}>
                  <span aria-hidden="true">←</span> View both features
                </button>
              </motion.div>
            </div>
          ) : (
            <div className="split-cards">
              {ORDER.map((id, index) => {
                const other = ORDER[1 - index];
                const hidden = hovered === other;
                return (
                  <div key={id} className="split-slot">
                    <motion.button
                      type="button"
                      className="split-card"
                      aria-label={`Play ${features[id].label} animation`}
                      tabIndex={hidden ? -1 : 0}
                      animate={{ opacity: hidden ? 0 : 1 }}
                      transition={{ duration: 0.5 }}
                      style={{ pointerEvents: hidden ? "none" : "auto" }}
                      onMouseEnter={() => setHovered(id)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered(id)}
                      onBlur={() => setHovered(null)}
                      onClick={() => setPlaying(id)}
                    >
                      <img src={features[id].image} alt={features[id].imageAlt} />
                      <span className="split-play-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24"><path d="m9 6 10 6-10 6z" /></svg>
                      </span>
                      <span className="split-card-label">{features[id].label}</span>
                    </motion.button>

                    {/* details of the other card, shown in this card's place */}
                    <AnimatePresence>
                      {hidden && (
                        <motion.div
                          className="split-details split-details-over"
                          // right of the hovered card they come in from the right, and the reverse
                          initial={{ opacity: 0, x: index === 1 ? 90 : -90 }}
                          animate={{
                            opacity: 1,
                            x: 0,
                            transition: { duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] },
                          }}
                          // leaving the card: they go back out the way they came
                          exit={{
                            opacity: 0,
                            x: index === 1 ? 90 : -90,
                            transition: { duration: 0.6, ease: "easeInOut" },
                          }}
                        >
                          <FullDetails id={other} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
