"use client";

import Image from "next/image";
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import {
  Barcode,
  Check,
  ChevronRight,
  ClipboardList,
  EllipsisVertical,
  FileText,
  GitBranch,
  Loader2,
  Printer,
  Trash2,
  Upload,
} from "lucide-react";

/**
 * Step-by-step animated demo (state `step`):
 *   2/3 the selected image or diagram card fades in
 *   4  the selected card moves to the top while the upload screen rises in below it
 *      (tracking: the card moves to the left column)
 *   5  (tracking) the upload screen fades in on the right
 *   6/7 the selected card glides into the PHOTO section
 *   8  the upload screen moves to the middle (tracking: grows and centres)
 *   9  cursor clicks the Upload button (it replaces "Add 7 row(s)")
 *  10  the PHOTO section is scanned (scan line sweeps over both photos)
 *  11  the empty fields appear, then the extracted details slide in from the top in one motion
 *  12  the button changes to "Create Work Order" and the cursor clicks it
 *  13  the button is pressed: click effect and loader (left of the label) start together
 *  14  the upload screen slides out to the left; the Work Orders screen comes in (creating...)
 *  15  the work order is created: the list loads and the new row flashes
 *  16  the arrow comes up from the bottom, moves to the row's kebab (⋮) icon and clicks it
 *  17  the actions dropdown opens slowly
 *  18  the arrow moves to "Print Scan Code" in the dropdown and clicks it
 *  19  the scan-code label (single barcode) opens over the Work Orders screen
 *  20  the barcode is scanned (red laser sweeps across it)
 *  21  the label moves left; "Live Order Progress Tracking" slides in (cutting in progress)
 *  22-26  cutting, grinding, fabrication, washing, tempering complete one by one
 */

// When (ms after the section scrolls into view) each step begins.
// Increase these numbers to slow the whole sequence down.
// Step 4 (the image moves left) comes just after the border light has gone round (GLOW_TIME).
// Step 6 (the image glides into PHOTO) starts shortly after the upload screen is visible,
// and step 8 (the screen moves to the middle) as soon as the image has landed.
const SCHEDULE = [
  0, 50, 900, 1500, 2400, 2800, 4100, 4200, 6000,
  8000, 11900, 16900, 18400, 19400, 21600, 23600, 25800, 27200,
  29100, 30600, 32700, 34500, 36000, 37500, 39000, 40500,
];
// Step 12 (Create Work Order appears) comes 1s after the table has finished filling:
// step 11 start + FIELDS_TIME + FILL_TIME + 1s.
const CREATE_STEP = 11; // index in SCHEDULE of step 12
// The diagram demo plays the same steps, each one from the Upload click on this much shorter (ms).
const DIAGRAM_STEP_CUT = 500;
// From step 12 on, the cut is one step smaller so Create Work Order still comes 1s after the fill.
const DIAGRAM_SCHEDULE = SCHEDULE.map(
  (ms, i) =>
    ms - DIAGRAM_STEP_CUT * (Math.max(0, Math.min(i, 14) - 7) - (i >= CREATE_STEP ? 1 : 0)),
);

const ease = [0.22, 1, 0.36, 1] as const;
// Light, dull white for the Read-an-order screen: applied alike to the screenshot and to the panels
// drawn over it so they stay matched; the table fields stay pure white and stand out against it.
const DULL = "[filter:brightness(0.955)]";

// ---- Order table drawn over the upload screenshot (its empty rows are covered) ----
// Geometry is in px of the screenshot canvas (1884 x 835); everything is positioned in %.
const IMG_W = 1884;
const IMG_H = 835;
// Work Orders screen as it looks once the order is created; shown in the final, tilted layout.
const WORK_ORDERS_FINAL = "/images/ai-order/work-orders-final.webp";
// Upload button, in screenshot pixels: just right of "Read again" (which ends at x 368).
const MAIN_BTN = { x: 381, y: 764, w: 180, h: 42 };
const imgPct = (v: number, of: number) => `${(v / of) * 100}%`;
// Cursor target: the centre of the Upload button, as % of the screenshot.
const MAIN_BTN_CLICK = imgPct(MAIN_BTN.x + MAIN_BTN.w / 2, IMG_W);
const COLS: [number, number][] = [
  [541, 108], // code
  [659, 99], // top W
  [769, 99], // bottom W
  [879, 99], // left L
  [989, 99], // right L
  [1098, 81], // qty
  [1189, 94], // thick (mm)
  [1293, 147], // edge work
  [1450, 100],
  [1561, 107],
  [1678, 111],
];
// Column headings of the table, one per entry in COLS
const TABLE_HEADINGS = ["CODE", "TOP W", "BOTTOM W", "LEFT L", "RIGHT L", "QTY", "THICK (MM)", "EDGE WIRE", "ROLLS", "CENTRE", "CLIPS/SET"];
const TABLE = { x: 483, y: 212, w: 1380, h: 474 }; // area of the screenshot whose rows are replaced
type FillRow =
  | { cells: string[] } // [code, topW, bottomW, leftL, rightL, qty, thick, edge]
  | { group: string; count: string };
const FILL: FillRow[] = [
  { group: "8mm r/g frosting", count: "4 ROW(S) · 4 PIECE(S)" },
  { cells: ["", "2510", "2510", "1650", "1650", "1", "8"] },
  { cells: ["", "1550", "1550", "1650", "1650", "1", "8"] },
  { cells: ["", "1580", "1580", "1650", "1650", "1", "8"] },
  { cells: ["", "2520", "2520", "1650", "1650", "1", "8"] },
  { group: "12mm", count: "1 ROW(S) · 1 PIECE(S)" },
  { cells: ["", "3420", "3420", "820", "820", "1", "12", "polish"] },
  { group: "12mm r/g", count: "2 ROW(S) · 3 PIECE(S)" },
  { cells: ["", "2167", "2167", "1294", "1294", "2", "12"] },
  { cells: ["", "1010", "1010", "1380", "1380", "1", "12"] },
];
// Read from door-sketch.png. The sketch gives no thickness, so that cell stays empty for manual entry.
const DIAGRAM_FILL: FillRow[] = [
  { group: "Fixed panel", count: "1 ROW(S) · 1 PIECE(S)" },
  { cells: ["", "915", "915", "560", "560", "1", ""] },
  { group: "Door", count: "1 ROW(S) · 1 PIECE(S)" },
  { cells: ["", "915", "915", "2134", "2134", "1", ""] },
];
const ROW_PITCH = TABLE.h / FILL.length;
const CELL_H = ROW_PITCH - 8;
const FIELDS_TIME = 0.5; // seconds for the empty fields to appear
const FILL_TIME = 3.5; // seconds for the details to slide in
const box = (x: number, rowIdx: number, w: number, h = CELL_H) => ({
  left: `${(x / IMG_W) * 100}%`,
  width: `${(w / IMG_W) * 100}%`,
  top: `${((TABLE.y + rowIdx * ROW_PITCH + (ROW_PITCH - h) / 2) / IMG_H) * 100}%`,
  height: `${(h / IMG_H) * 100}%`,
});

// After the photos are placed, the upload screen grows by this factor and centres in the section.
const ENLARGE = 1.18;
const ENLARGE_TIME = 1.6;
// Zoom-in on the right side of the Work Orders page while the kebab dropdown is used.
const ZOOM = 1.4;
const MOVE_TIME = 1.6; // seconds for each card move
const UPLOAD_MOVE_TIME = 1.3; // move into the PHOTO section
const TRACKING_DONE_DELAY = 1200; // after the last tracking stage, before the play button shows
// After the new work order appears (step 15) its row glows for 2s; the scene then holds for 1s more
// before the demo reports that it has finished.
const NEW_ORDER_GLOW = 2000;
const ORDER_FINAL_LAYOUT_DELAY = NEW_ORDER_GLOW + 1000;

// Final tilt of the Work Orders screen, as the four corners it must land on (px of the design
// reference, clockwise from top-left). Only their shape matters: they are scaled to the panel.
// Top edge rises ~8deg to the right, bottom edge is almost level, left side recedes.
type Point = readonly [number, number];
const TILT_CORNERS: readonly Point[] = [
  [923, 318],
  [1627, 218],
  [1587, 708],
  [856, 704],
];
const TILT_FIT = 0.95; // tilted screen's overall width / flat panel width
const TILT_GROW = 10; // px added to the tilted screen's width (height follows)
// How far the tilted screen sits from the centre of its column, as a share of its width.
const TILT_SHIFT_X = 0.035; // right
const TILT_SHIFT_Y = -0.08; // up
const TILT_TIME = 1.4; // when a tab is opened directly
// Slow move to the right column while tilting, after the demo has played. The page times its
// left-hand text against this so both finish together.
export const GLIDE_TIME = 2.8;
// Mirror image of the screen on the floor: same bottom edge (a little lower), top corners flipped down.
const REFLECT_GAP = 16;
const REFLECT_CORNERS: readonly Point[] = [
  [923, 2 * 704 - 318 + REFLECT_GAP],
  [1627, 2 * 708 - 218 + REFLECT_GAP],
  [1587, 708 + REFLECT_GAP],
  [856, 704 + REFLECT_GAP],
];
const REFLECT_MASK =
  "linear-gradient(to top, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.18) 15%, transparent 33%)";
// Glass slab edge on the right and bottom plus a blue glow (the order demo sits on a navy section).
const TILT_SHADOW =
  "2px 1px 0px 0px #e0efff, 4px 2px 0px 0px #a9d0ff, 6px 3px 0px 0px #74b0f7, 8px 4px 0px 0px #4a90e6, 0px 0px 46px 2px rgba(56,150,255,0.5), 18px 30px 60px -10px rgba(0,10,30,0.55)";
const ORDER_FLAT_SHADOW =
  "0px 0px 0px 0px #e0efff, 0px 0px 0px 0px #a9d0ff, 0px 0px 0px 0px #74b0f7, 0px 0px 0px 0px #4a90e6, 0px 0px 36px 0px rgba(56,150,255,0.35), 0px 24px 60px -18px rgba(0,10,30,0.55)";
const TRACKING_SHADOW = "0px 32px 76px -20px rgba(0,68,117,0.5)";

type StartBox = { x: number; y: number; w: number; h: number };

/** CSS matrix3d that takes a w x h box (origin top-left) `t` of the way to `corners`. */
function tiltTransform(
  t: number,
  w: number,
  h: number,
  corners: readonly Point[] = TILT_CORNERS,
  start: StartBox | null = null, // where the box starts, relative to itself (default: in place)
) {
  if (!w || !h || (t <= 0 && !start)) return "none";
  const xs = TILT_CORNERS.map((c) => c[0]);
  const ys = TILT_CORNERS.map((c) => c[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const k = (w * TILT_FIT + TILT_GROW) / (maxX - minX);
  const s = start ?? { x: 0, y: 0, w, h };
  const flat: Point[] = [
    [s.x, s.y],
    [s.x + s.w, s.y],
    [s.x + s.w, s.y + s.h],
    [s.x, s.y + s.h],
  ];
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners.map(
    ([cx, cy], i): Point => {
      const x = w / 2 + w * TILT_SHIFT_X + (cx - (minX + maxX) / 2) * k;
      const y = h / 2 + w * TILT_SHIFT_Y + (cy - (minY + maxY) / 2) * k;
      return [
        flat[i][0] + (x - flat[i][0]) * t,
        flat[i][1] + (y - flat[i][1]) * t,
      ];
    },
  );
  // Projective map of the unit square onto the four corners.
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const gx = (sx * dy2 - dx2 * sy) / det;
  const gy = (dx1 * sy - sx * dy1) / det;
  const m = [
    (x1 - x0 + gx * x1) / w,
    (y1 - y0 + gx * y1) / w,
    0,
    gx / w,
    (x3 - x0 + gy * x3) / h,
    (y3 - y0 + gy * y3) / h,
    0,
    gy / h,
    0,
    0,
    1,
    0,
    x0,
    y0,
    0,
    1,
  ];
  return `matrix3d(${m.map((n) => n.toFixed(8)).join(",")})`;
}

// Both cards share one identical box (same width and height) and the image is cropped to fill it.
// Poses are % of the stage: left/width = % of width, top/height = % of height.
// The stage is a narrow left photo column (0-18%) + the big upload screen (right 82%).
const STAGE_H_OVER_W = 0.3634; // stage height / stage width
const CARD_AR = 0.82; // card width / height
type Pose = { left: number; top: number; height: number; width?: number };
// The note card takes the photo's own shape, so no empty bands show around it.
const NOTE_AR = 354 / 386; // handwritten-note.png width / height
const noteWidth = (height: number) => height * STAGE_H_OVER_W * NOTE_AR;
const NOTE_ROW_H = 85; // a little smaller than the stage
const NOTE_ROW: Pose = {
  left: (100 - noteWidth(NOTE_ROW_H)) / 2,
  top: (100 - NOTE_ROW_H) / 2,
  height: NOTE_ROW_H,
  width: noteWidth(NOTE_ROW_H),
}; // centred, after reveal
// Same for the diagram card.
const SKETCH_AR = 1154 / 1600; // door-sketch.png width / height
const sketchWidth = (height: number) => height * STAGE_H_OVER_W * SKETCH_AR;
const SKETCH_ROW: Pose = {
  left: (100 - sketchWidth(NOTE_ROW_H)) / 2,
  top: (100 - NOTE_ROW_H) / 2,
  height: NOTE_ROW_H,
  width: sketchWidth(NOTE_ROW_H),
};
const NOTE_LEFT: Pose = { left: 1, top: 28, height: 44, width: noteWidth(44) }; // left column, vertically centred
const SKETCH_LEFT: Pose = { left: 1, top: 22, height: 56, width: sketchWidth(56) }; // same width as the note
// In the PHOTO section each image sits in its own full-width slot, picture centred, white space on both sides.
const NOTE_PANEL: Pose = { left: 17.5, top: 12, height: 38, width: 21.5 };
const SKETCH_PANEL: Pose = { left: 19.5, top: 54, height: 35, width: 18.2 };
const SKETCH_ORDER_PANEL: Pose = { left: 19.5, top: 17.3, height: 69.4, width: sketchWidth(69.4) };
const NOTE_ORDER_PANEL: Pose = { left: 19.5, top: 24.7, height: 54.6, width: noteWidth(54.6) };
// Order demo: it plays inside a half-width column, so the stage is stacked instead: the image on
// top and the upload screen below it, at the full width so it can be read. Once the image has
// landed in it, the screen moves to the middle.
const STACK_H_OVER_W = 0.66; // stage height / stage width
const STACK_SCREEN_W = 100; // screen width, % of stage width
const STACK_SCREEN_H = (STACK_SCREEN_W * (IMG_H / IMG_W)) / STACK_H_OVER_W;
const STACK_SCREEN_LEFT = (100 - STACK_SCREEN_W) / 2;
const STACK_SCREEN_TOP = 100 - STACK_SCREEN_H;
const STACK_ENLARGE_Y = `${50 - (STACK_SCREEN_TOP + STACK_SCREEN_H / 2)}%`; // to the middle
const stackedCard = (ar: number, top: number, height: number): Pose => {
  const width = height * STACK_H_OVER_W * ar;
  return { left: (100 - width) / 2, top, height, width };
};
// A pose inside the side-by-side screen (right 82% of the stage), moved onto the stacked screen.
const stackedPanel = (p: Pose): Pose => ({
  left: STACK_SCREEN_LEFT + ((p.left - 18) / 82) * STACK_SCREEN_W,
  width: ((p.width ?? 0) / 82) * STACK_SCREEN_W,
  top: STACK_SCREEN_TOP + (p.top * STACK_SCREEN_H) / 100,
  height: (p.height * STACK_SCREEN_H) / 100,
});
// Same centre, `k` times the size.
const shrink = (p: Pose, k: number): Pose => {
  const width = (p.width ?? 0) * k;
  const height = p.height * k;
  return {
    left: p.left + ((p.width ?? 0) - width) / 2,
    top: p.top + (p.height - height) / 2,
    width,
    height,
  };
};
const NOTE_STACK = {
  row: stackedCard(NOTE_AR, 18, 64), // centred, after reveal
  top: stackedCard(NOTE_AR, 0.5, 30), // above the upload screen
  panel: shrink(stackedPanel(NOTE_ORDER_PANEL), 0.8),
};
const SKETCH_STACK = {
  row: stackedCard(SKETCH_AR, 8, 86),
  top: stackedCard(SKETCH_AR, 0.5, 30),
  panel: stackedPanel(SKETCH_ORDER_PANEL),
};
const pct = (p: Pose) => ({
  left: `${p.left}%`,
  top: `${p.top}%`,
  height: `${p.height}%`,
  width: `${p.width ?? p.height * STAGE_H_OVER_W * CARD_AR}%`,
});

// Delay (s) after the image has finished sliding in before the light starts circling its border.
const GLOW_DELAY = 0;
const GLOW_TIME = 1.4; // border lap
const REVEAL_TIME = 0.45; // image fade-in

/**
 * Image card. After it reveals, a soft glass light travels once around its
 * outside border (a thin 2px conic-gradient spinning behind the card), then fades.
 */
function GlowCard({
  show,
  pose,
  label,
  hideLabel,
  landed,
  fit,
  imageFit,
  row,
  flush = false,
  src,
  alt,
  width,
  height,
}: {
  show: boolean;
  pose: Pose;
  label: string;
  hideLabel: boolean;
  landed: boolean;
  fit: number; // share of the PHOTO slot width the picture takes (rest stays white)
  imageFit: "cover" | "contain";
  row: Pose;
  flush?: boolean;
  src: string;
  alt: string;
  width: number;
  height: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, ...pct(row) }}
      animate={{
        opacity: show ? 1 : 0,
        scale: show ? 1 : 0.9,
        ...pct(pose),
      }}
      transition={{
        opacity: { duration: REVEAL_TIME, ease: "easeOut" },
        scale: { duration: REVEAL_TIME, ease: "easeOut" },
        default: { duration: landed ? UPLOAD_MOVE_TIME : MOVE_TIME, ease },
      }}
      className="absolute rounded-xl shadow-[0_18px_36px_-14px_rgba(15,40,70,0.45)]"
    >
      {/* heading above the card: fades in with the reveal, fades out once the card is placed in the PHOTO section */}
      <motion.span
        className="pointer-events-none absolute inset-x-0 -top-7 whitespace-nowrap text-center text-xs font-semibold tracking-tight text-white sm:text-sm"
        initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
        animate={
          show && !hideLabel
            ? { opacity: 1, y: 0, filter: "blur(0px)" }
            : { opacity: 0, y: 8, filter: "blur(6px)" }
        }
        transition={{
          duration: show && !hideLabel ? REVEAL_TIME : 0.9,
          delay: 0,
          ease,
        }}
      >
        {label}
      </motion.span>

      {/* travelling halo — sits behind the card, only the part outside the edge shows */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute -inset-[2px] overflow-hidden rounded-[18px] drop-shadow-[0_0_6px_rgba(255,255,255,1)]"
        initial={{ opacity: 0 }}
        animate={show ? { opacity: [0, 1, 1, 0] } : {}}
        transition={{
          duration: GLOW_TIME,
          delay: GLOW_DELAY,
          times: [0, 0.12, 0.8, 1],
        }}
      >
        <motion.span
          className="absolute left-1/2 top-1/2 aspect-square w-[220%] -translate-x-1/2 -translate-y-1/2"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, transparent 140deg, rgba(255,255,255,0.5) 260deg, #ffffff 320deg, #ffffff 360deg)",
          }}
          initial={{ rotate: 0 }}
          animate={show ? { rotate: 360 } : {}}
          transition={{
            duration: GLOW_TIME,
            delay: GLOW_DELAY,
            ease: "easeInOut",
          }}
        />
      </motion.span>

      {/* water ripples spreading from the card as it lands in the PHOTO section */}
      {landed &&
        [0].map((d) => (
          <motion.span
            key={d}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-xl border-2 border-slate-400/60"
            initial={{ opacity: 0, scale: 1 }}
            animate={{ opacity: [0, 0.7, 0], scale: [1, 1.15, 1.7] }}
            transition={{
              duration: 1.5,
              delay: UPLOAD_MOVE_TIME * 0.75 + d,
              ease: "easeOut",
            }}
          />
        ))}

      {/* card with a thin glass rim. The picture keeps its shape and corners while it moves; no squash or morph */}
      <div
        className={`relative flex h-full items-center justify-center overflow-hidden rounded-xl transition-colors duration-700 ${
          landed && !flush ? "border border-slate-300 bg-white" : ""
        }`}
      >
        {/* picture frame: fills the card while travelling, then narrows to the natural picture width so white slot space shows on both sides */}
        <motion.div
          className="relative h-full overflow-hidden"
          initial={{ width: "100%" }}
          animate={{ width: landed ? `${fit * 100}%` : "100%" }}
          transition={{ duration: UPLOAD_MOVE_TIME, ease }}
        >
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            sizes="(min-width: 768px) 480px, 45vw"
            className={`block h-full w-full ${
              imageFit === "contain" ? "object-contain" : "object-cover"
            }`}
          />
          {landed && !flush && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-slate-400/50"
            />
          )}
        </motion.div>
        {!flush && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/80"
          />
        )}
      </div>
    </motion.div>
  );
}

/** Arrow cursor: dark outline, two faces filled with a dark-green to light-green gradient. Tip is at the top-left. */
function ArrowShapes() {
  return (
    <>
      <defs>
        <linearGradient id="cursorGreenTop" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#0b4f2a" />
          <stop offset="1" stopColor="#5ee08f" />
        </linearGradient>
        <linearGradient id="cursorGreenBottom" x1="0" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#0b4f2a" />
          <stop offset="1" stopColor="#1f9d55" />
        </linearGradient>
      </defs>
      {/* outline */}
      <path
        d="M10 8 L94 50 L52 58 L40 94 Z"
        fill="#2b3531"
        stroke="#2b3531"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      {/* upper face */}
      <path d="M10 8 L94 50 L52 58 Z" fill="url(#cursorGreenTop)" />
      {/* lower face */}
      <path d="M10 8 L52 58 L40 94 Z" fill="url(#cursorGreenBottom)" />
    </>
  );
}

// ---- Live Order Progress Tracking: the five production stages of the order ----
const TRACK_STAGES = [
  { name: "Cutting", note: "Glass cut to size", time: "10:42 AM" },
  { name: "Grinding", note: "Edges ground and polished", time: "11:05 AM" },
  { name: "Fabrication", note: "Holes and cutouts done", time: "11:31 AM" },
  { name: "Washing", note: "Washed and inspected", time: "11:48 AM" },
  { name: "Tempering", note: "Toughened in the furnace", time: "12:20 PM" },
];

// ---- Work Orders list, drawn over the screenshot so rows can be added and the dropdown can sit under any row ----
const WO_W = 1919; // screenshot canvas
const WO_H = 945;
const WO_X0 = 262; // table body left / width / first row top / row height (canvas px)
const WO_BW = 1648;
const WO_Y0 = 349;
const WO_ROW = 60;
const wx = (x: number) => `${(x / WO_W) * 100}%`;
const wy = (y: number) => `${(y / WO_H) * 100}%`;
const cx = (x: number) => `${((x - WO_X0) / WO_BW) * 100}%`; // x inside a row
const cw = (w: number) => `${(w / WO_BW) * 100}%`;

type WoOrder = {
  wo: string;
  pi: string;
  bk: string;
  party: string;
  date: string;
  stages: string;
  pct: number;
  products: number;
  qty: number;
  sqm: string;
};
// ORDERS[0] is the order that gets created; the others are already in the list.
const ORDERS: WoOrder[] = [
  {
    wo: "WO-20261119-115",
    pi: "PI-20261119-121",
    bk: "ORD-20261119-141",
    party: "Sunrise Interiors",
    date: "19/11/2026",
    stages: "0/5",
    pct: 0,
    products: 3,
    qty: 12,
    sqm: "8.4",
  },
  {
    wo: "WO-20261118-114",
    pi: "PI-20261118-120",
    bk: "ORD-20261118-140",
    party: "XYZ Solutions",
    date: "18/11/2026",
    stages: "5/5",
    pct: 100,
    products: 2,
    qty: 16,
    sqm: "10.9",
  },
  {
    wo: "WO-20261118-113",
    pi: "PI-20261118-119",
    bk: "ORD-20261118-139",
    party: "Metro Glazing",
    date: "18/11/2026",
    stages: "5/5",
    pct: 100,
    products: 4,
    qty: 24,
    sqm: "17.2",
  },
  {
    wo: "WO-20261117-112",
    pi: "PI-20261117-118",
    bk: "ORD-20261117-138",
    party: "Skyline Interiors",
    date: "17/11/2026",
    stages: "5/5",
    pct: 100,
    products: 1,
    qty: 6,
    sqm: "4.1",
  },
];

function OrderCells({ o }: { o: WoOrder }) {
  const chip =
    "absolute top-1/2 flex h-[46%] -translate-y-1/2 items-center justify-center rounded-[3px] border border-cyan-200 bg-cyan-50 text-[0.72cqw] font-semibold text-cyan-900";
  const txt =
    "absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-[0.74cqw] font-medium text-slate-800";
  return (
    <>
      <span className={chip} style={{ left: cx(280), width: cw(138) }}>
        {o.wo}
      </span>
      <span className={chip} style={{ left: cx(463), width: cw(127) }}>
        {o.pi}
      </span>
      <span className={chip} style={{ left: cx(616), width: cw(142) }}>
        {o.bk}
      </span>
      <span className={txt} style={{ left: cx(785) }}>
        {o.party}
      </span>
      <span className={txt} style={{ left: cx(970) }}>
        {o.date}
      </span>
      {/* progress pill */}
      <span
        className="absolute top-1/2 flex h-[58%] -translate-y-1/2 flex-col justify-center gap-[2px] rounded-md border border-cyan-200 bg-cyan-50/60 px-[0.45cqw]"
        style={{ left: cx(1120), width: cw(144) }}
      >
        <span className="flex items-center justify-between text-[0.5cqw] font-medium text-slate-600">
          <span>{o.stages} stages</span>
          <span className="flex items-center">
            {o.pct}% <ChevronRight className="h-[0.7cqw] w-[0.7cqw]" />
          </span>
        </span>
        <span className="block h-[0.35cqw] overflow-hidden rounded-full bg-slate-200">
          <span
            className="block h-full rounded-full bg-emerald-500"
            style={{ width: `${o.pct}%` }}
          />
        </span>
      </span>
      <span className={txt + " -translate-x-1/2"} style={{ left: cx(1405) }}>
        {o.products}
      </span>
      <span className={txt + " -translate-x-1/2"} style={{ left: cx(1552) }}>
        {o.qty}
      </span>
      <span className={txt} style={{ left: cx(1592) }}>
        {o.sqm}
      </span>
      <span className={txt + " text-slate-300"} style={{ left: cx(1741) }}>
        —
      </span>
      {/* actions: document + kebab */}
      <span
        className="absolute top-1/2 flex h-[50%] -translate-y-1/2 items-center justify-center rounded-md border border-purple-100 bg-purple-50 text-purple-600"
        style={{ left: cx(1824), width: cw(31) }}
      >
        <FileText className="h-[55%] w-[55%]" />
      </span>
      <span
        className="absolute top-1/2 flex h-[50%] -translate-y-1/2 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700"
        style={{ left: cx(1862), width: cw(31) }}
      >
        <EllipsisVertical className="h-[60%] w-[60%]" />
      </span>
    </>
  );
}

function OrdersTable({ step }: { step: number }) {
  const rowBase = "absolute border-b border-slate-200 bg-white";
  const rowBox = { left: wx(WO_X0), width: wx(WO_BW), height: wy(WO_ROW) };
  return (
    <>
      {/* covers the screenshot's own row and baked-in dropdown */}
      <div
        aria-hidden
        className="absolute bg-white"
        style={{
          left: wx(WO_X0),
          width: wx(WO_BW),
          top: wy(WO_Y0),
          height: wy(872 - WO_Y0),
        }}
      />

      {/* orders that already exist: they slide down one slot when the new order is added */}
      {ORDERS.slice(1).map((o, k) => {
        const i = k + 1;
        const slot = step >= 14 ? i : i - 1;
        return (
          <motion.div
            key={o.wo}
            className={rowBase}
            style={rowBox}
            initial={{ top: wy(WO_Y0 + (i - 1) * WO_ROW) }}
            animate={{ top: wy(WO_Y0 + slot * WO_ROW) }}
            transition={{
              duration: step === 14 ? 0.6 : 0,
              delay: step === 14 ? 1 : 0,
              ease,
            }}
          >
            <OrderCells o={o} />
          </motion.div>
        );
      })}

      {/* loading row while the work order is being created. It is removed once it has faded out:
          left in place (even invisible) it makes the browser draw the new row below it at low
          resolution, so that row looks blurred on the tilted screen. */}
      <AnimatePresence>
          {step === 14 && (
          <motion.div
            aria-hidden
            className={rowBase + " flex items-center gap-[1%] px-[1.8%]"}
            style={{ ...rowBox, top: wy(WO_Y0) }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.4, delay: 1.3 } }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            <Loader2 className="h-[38%] w-[2%] shrink-0 animate-spin text-[#0c78b8]" />
            <span className="text-[0.85cqw] font-semibold text-slate-600">
              Creating work order…
            </span>
            <span className="ml-[3%] h-[26%] w-[14%] animate-pulse rounded bg-slate-200" />
            <span className="h-[26%] w-[10%] animate-pulse rounded bg-slate-200" />
            <span className="h-[26%] w-[8%] animate-pulse rounded bg-slate-200" />
          </motion.div>
          )}
      </AnimatePresence>

      {/* the new work order, top of the list */}
      <motion.div
        className={rowBase}
        style={{ ...rowBox, top: wy(WO_Y0) }}
        initial={{ opacity: 0 }}
        animate={{ opacity: step >= 15 ? 1 : 0 }}
        transition={{ duration: step >= 15 ? 0.5 : 0 }}
      >
        <OrderCells o={ORDERS[0]} />
        <motion.span
          className="absolute inset-0 bg-emerald-400/25"
          initial={{ opacity: 0 }}
          animate={step >= 15 ? { opacity: [0, 1, 0.4, 1, 0] } : { opacity: 0 }}
          transition={{ duration: step >= 15 ? NEW_ORDER_GLOW / 1000 : 0 }}
        />
      </motion.div>

      {/* actions dropdown for the 2nd order; opens slowly from the top */}
      <motion.div
        className="absolute z-10 rounded-xl border border-slate-200 bg-white shadow-[0_8px_24px_-6px_rgba(15,23,42,0.25)]"
        style={{
          left: wx(1716),
          top: wy(462),
          width: wx(176),
          height: wy(132),
        }}
        initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
        animate={{
          clipPath:
            step >= 17 ? "inset(-15% -10% -25% -10%)" : "inset(0% 0% 100% 0%)",
        }}
        transition={{ duration: step >= 17 ? 1.1 : 0, ease }}
      >
        {[
          {
            icon: <Printer className="h-[55%] w-[55%]" />,
            label: "Print Work Order",
          },
          {
            icon: <Barcode className="h-[55%] w-[55%]" />,
            label: "Print Scan Code",
          },
          {
            icon: <GitBranch className="h-[55%] w-[55%]" />,
            label: "View stages",
          },
        ].map((it) => (
          <div
            key={it.label}
            className="flex h-1/3 items-center gap-[7%] px-[7%]"
          >
            <span className="flex h-[64%] w-[16%] items-center justify-center rounded-md border border-cyan-200 bg-cyan-50 text-cyan-700">
              {it.icon}
            </span>
            <span className="whitespace-nowrap text-[0.78cqw] font-medium text-slate-800">
              {it.label}
            </span>
          </div>
        ))}
      </motion.div>
    </>
  );
}

type AiOrderPlacementDemoProps = {
  autoplay?: boolean;
  fillHeight?: boolean;
  mode?: "order" | "tracking";
  uploadType?: "image" | "diagram";
  onComplete?: () => void;
  /** Start without waiting for the first 75% view (tracking: used when the loop restarts). */
  playImmediately?: boolean;
};

export default function AiOrderPlacementDemo({
  autoplay = true,
  fillHeight = false,
  mode = "order",
  uploadType = "image",
  playImmediately = false,
  onComplete,
}: AiOrderPlacementDemoProps) {
  const ref = useRef<HTMLDivElement>(null);
  // The order demo starts once 30% of it is on screen. The tracking demo waits until 75% of it is
  // visible below the sticky navbar (the top margin leaves room for it).
  const inView = useInView(
    ref,
    mode === "tracking"
      ? { once: true, amount: 0.75, margin: "-80px 0px 0px 0px" }
      : { once: true, amount: 0.3 },
  );
  // Tracking only: whether the demo is on screen right now. Its clock runs only while it is, so
  // scrolling away pauses the animation and coming back carries on from the same point.
  const onScreen = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();
  const isDiagram = mode === "order" && uploadType === "diagram";
  const fillRows = isDiagram ? DIAGRAM_FILL : FILL;
  const schedule = isDiagram ? DIAGRAM_SCHEDULE : SCHEDULE;
  const stepCut = isDiagram ? DIAGRAM_STEP_CUT : 0;
  const finalDelay = ORDER_FINAL_LAYOUT_DELAY;
  const firstStep = mode === "order" ? 0 : 15;
  const lastStep = mode === "order" ? 15 : 26;
  const [step, setStep] = useState(autoplay ? firstStep : lastStep);

  // Tilt once the demo has settled into its final column (it needs that column's extra height).
  const tilted = mode === "order" && fillHeight && step >= 15;
  const panelRef = useRef<HTMLDivElement>(null);
  const reflectRef = useRef<HTMLDivElement>(null);
  const startBox = useRef<StartBox | null>(null);
  const fromRect = useRef<DOMRect | null>(null); // panel on screen just before the layout changes
  const tilt = useMotionValue(0);
  const [tiltTime] = useState(
    autoplay ? GLIDE_TIME : TILT_TIME,
  );

  // Written straight to the elements so the first frame after a layout change is already right.
  const applyTilt = useCallback(() => {
    const el = panelRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const t = tilt.get();
    const start = startBox.current;
    el.style.transform = tiltTransform(t, w, h, TILT_CORNERS, start);
    // The panel starts scaled up from its new column size, so its corners start smaller to match.
    const scale = start && w ? start.w / w : 1;
    el.style.setProperty(
      "--panel-radius",
      `${16 / (1 + (scale - 1) * (1 - t))}px`,
    );
    if (reflectRef.current) {
      reflectRef.current.style.transform = tiltTransform(1, w, h, REFLECT_CORNERS);
    }
  }, [tilt]);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const observer = new ResizeObserver(applyTilt);
    observer.observe(el);
    const unsubscribe = tilt.on("change", applyTilt);
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [applyTilt, tilt]);

  // When the layout switches to two columns, keep the panel where it was on screen; the tilt
  // animation then carries it from there to its final place in one continuous move.
  useLayoutEffect(() => {
    const from = fromRect.current;
    const el = panelRef.current;
    if (fillHeight && from && el?.offsetParent) {
      fromRect.current = null;
      const parent = el.offsetParent.getBoundingClientRect();
      startBox.current = {
        x: from.left - parent.left - el.offsetLeft,
        y: from.top - parent.top - el.offsetTop,
        w: from.width,
        h: from.height,
      };
    }
    applyTilt();
  }, [applyTilt, fillHeight]);

  useEffect(() => {
    const controls = animate(tilt, tilted ? 1 : 0, {
      duration: reduce || !tilted ? 0 : tiltTime,
      ease: startBox.current ? "easeInOut" : ease,
    });
    return () => controls.stop();
  }, [reduce, tilt, tiltTime, tilted]);

  useEffect(() => {
    if (!autoplay) return;
    if (mode === "tracking") return; // runs on its own clock below
    if (!inView && !playImmediately) return;
    const finish = () => {
      if (!reduce) fromRect.current = panelRef.current?.getBoundingClientRect() ?? null;
      onComplete?.();
    };
    if (reduce) {
      const timers = [setTimeout(() => setStep(lastStep), 0)];
      if (onComplete) timers.push(setTimeout(finish, finalDelay));
      return () => timers.forEach(clearTimeout);
    }
    const segmentStart = firstStep === 0 ? 0 : schedule[firstStep - 1];
    const timers = schedule.slice(firstStep, lastStep).map((ms, i) =>
      setTimeout(() => {
        const nextStep = firstStep + i + 1;
        setStep(nextStep);
      }, ms - segmentStart),
    );
    if (mode === "order" && onComplete) {
      timers.push(
        setTimeout(
          finish,
          schedule[lastStep - 1] - segmentStart + finalDelay,
        ),
      );
    }
    return () => timers.forEach(clearTimeout);
  }, [
    autoplay,
    finalDelay,
    firstStep,
    inView,
    playImmediately,
    lastStep,
    mode,
    onComplete,
    reduce,
    schedule,
  ]);

  // Tracking: the stages advance on a clock that counts only while the demo is on screen, so it pauses
  // when the reader scrolls away and resumes from the same moment when they come back. Once the last
  // stage has completed and settled it reports the end (the page then starts the next loop).
  const trackingElapsed = useRef(0);
  const trackingReported = useRef(false);
  const trackingRunning =
    mode === "tracking" && autoplay && !reduce && (inView || playImmediately) && onScreen;
  useEffect(() => {
    // Reduced motion: show the finished stages straight away, with no loop.
    if (!(mode === "tracking" && autoplay && reduce)) return;
    const timer = setTimeout(() => setStep(lastStep), 0);
    return () => clearTimeout(timer);
  }, [autoplay, lastStep, mode, reduce]);
  useEffect(() => {
    if (!trackingRunning) return;
    const segmentStart = schedule[firstStep - 1];
    const offsets = schedule.slice(firstStep, lastStep).map((ms) => ms - segmentStart);
    const end = offsets[offsets.length - 1] + TRACKING_DONE_DELAY;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      trackingElapsed.current += now - last;
      last = now;
      const elapsed = trackingElapsed.current;
      setStep(firstStep + offsets.filter((ms) => ms <= elapsed).length);
      if (elapsed >= end && !trackingReported.current) {
        trackingReported.current = true;
        onComplete?.();
      }
    };
    tick();
    const timer = setInterval(tick, 50);
    return () => clearInterval(timer);
  }, [firstStep, lastStep, onComplete, schedule, trackingRunning]);

  return (
    <section
      className={`${fillHeight ? "" : "overflow-hidden"} ${
        mode === "order"
          ? "flex w-full flex-col justify-center"
          : "mx-auto mt-6 max-w-6xl rounded-3xl bg-gradient-to-br from-[#e9eeee] via-[#eef2f2] to-[#e4ebec]"
      }`}
    >
      <div
        ref={ref}
        className="w-full px-3 md:px-3"
        // same gap above and below the screen as at its sides (12px + the 2% the screen leaves free)
        style={mode === "tracking" ? { paddingBlock: "calc(12px + 2%)" } : undefined}
      >
        {/* Stage: narrow photo column on the left, big upload screen on the right (full size from the start). */}
        {/* Vertical padding reserves the final (enlarged) height from the start, so the section never jumps. */}
        <div
          className={`relative mx-auto w-full max-w-none ${
            mode === "tracking"
              ? "mt-0"
              : fillHeight
                ? "mt-3 py-[22%] lg:py-[15%]"
                : "" // no padding: the demo stays within the height of the text beside it
          }`}
          // the Work Orders screen is taller than the stage: make the stage exactly as tall
          style={mode === "tracking" ? { paddingBlock: "5.47%" } : undefined}
        >
          <motion.div
            className={`relative w-full ${fillHeight ? "invisible" : ""}`}
            style={{
              // the final (finished) layout keeps the short stage
              aspectRatio: mode === "order" && !fillHeight ? 1 / STACK_H_OVER_W : 2.752,
              transformOrigin: "59% 50%",
            }}
            animate={
              mode === "order"
                ? step >= 14
                  ? { x: "-115%", y: STACK_ENLARGE_Y, opacity: 0 }
                  : step >= 8
                    ? { x: "0%", y: STACK_ENLARGE_Y, opacity: 1 }
                    : { x: "0%", y: "0%", opacity: 1 }
                : step >= 14
                  ? { scale: ENLARGE, x: "-115%", opacity: 0 }
                  : step >= 8
                    ? { scale: ENLARGE, x: "-9%", opacity: 1 }
                    : { scale: 1, x: "0%", opacity: 1 }
            }
            transition={{
              duration: step >= 14 ? 1.2 : step >= 8 ? ENLARGE_TIME : 0,
              ease,
            }}
          >
            {/* Upload screen: the screenshot and everything drawn over it fade in as one piece */}
            <motion.div
              className="absolute [container-type:inline-size]"
              style={
                mode === "order"
                  ? {
                      left: `${STACK_SCREEN_LEFT}%`,
                      width: `${STACK_SCREEN_W}%`,
                      bottom: 0,
                      aspectRatio: IMG_W / IMG_H,
                    }
                  : { right: 0, top: 0, width: "82%", height: "100%" }
              }
              initial={{ opacity: 0, scale: 0.98, y: mode === "order" ? "30%" : "0%" }}
              animate={
                // order demo: the screen rises into place while the image moves to the top
                step >= (mode === "order" ? 4 : 5)
                  ? { opacity: 1, scale: 1, y: "0%" }
                  : { opacity: 0, scale: 0.98, y: mode === "order" ? "30%" : "0%" }
              }
              transition={
                mode === "order"
                  ? { duration: step >= 4 ? MOVE_TIME : 0, ease }
                  : { duration: step >= 5 ? 1.1 : 0, ease: "easeOut" }
              }
            >
              {/* ERP screen */}
              <div
                className={`absolute inset-0 overflow-hidden rounded-2xl border border-slate-200 bg-white ${DULL}`}
                style={{ boxShadow: mode === "order" ? ORDER_FLAT_SHADOW : TRACKING_SHADOW }}
              >
                <Image
                  src="/images/ai-order/erp-empty-v2.png"
                  alt="Glass ERP screen for reading a glass order from an uploaded file"
                  width={1884}
                  height={835}
                  sizes="(min-width: 896px) 896px, 100vw"
                  className="h-full w-full"
                />
              </div>

              {/* Heading of the upload screen, redrawn larger so it reads clearly */}
              <motion.div
                aria-hidden
                className={`pointer-events-none absolute z-10 flex items-center bg-white ${DULL}`}
                style={{
                  left: `${(90 / IMG_W) * 100}%`,
                  width: `${(400 / IMG_W) * 100}%`,
                  top: `${(14 / IMG_H) * 100}%`,
                  height: `${(48 / IMG_H) * 100}%`,
                }}
              >
                <span className="whitespace-nowrap text-[1.7cqw] font-semibold tracking-tight text-slate-900">
                  Read an order from a {uploadType === "image" ? "photo" : "diagram"}
                </span>
              </motion.div>

              {/* Table column headings, redrawn larger and darker over the screenshot's faint ones */}
              <div
                aria-hidden
                className={`pointer-events-none absolute z-10 bg-[#f0f2f7] ${DULL}`}
                style={{
                  left: `${(530 / IMG_W) * 100}%`,
                  width: `${(1330 / IMG_W) * 100}%`,
                  top: `${(170 / IMG_H) * 100}%`,
                  height: `${(40 / IMG_H) * 100}%`,
                }}
              >
                {TABLE_HEADINGS.map((label, ci) => (
                  <span
                    key={label}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[0.95cqw] font-bold tracking-wide text-slate-700"
                    style={{ left: `${((COLS[ci][0] + COLS[ci][1] / 2 - 530) / 1330) * 100}%` }}
                  >
                    {label}
                  </span>
                ))}
              </div>

              {/* Footer, right side: covers the screenshot's buttons. Cancel sits at the far right until the
                  table is filled (step 12); then it slides left and Create Work Order appears beside it. */}
              <motion.div
                aria-hidden
                className={`pointer-events-none absolute z-10 bg-white ${DULL}`}
                style={{
                  left: `${(1380 / IMG_W) * 100}%`,
                  width: `${(492 / IMG_W) * 100}%`,
                  top: `${(754 / IMG_H) * 100}%`,
                  height: `${(60 / IMG_H) * 100}%`,
                }}
              >
                {/* Cancel */}
                <motion.span
                  className="absolute flex items-center justify-center rounded-lg border border-slate-300 bg-white text-[1.05cqw] font-medium text-slate-800"
                  style={{
                    top: `${(10 / 60) * 100}%`,
                    height: `${(42 / 60) * 100}%`,
                    width: `${(91 / 492) * 100}%`,
                  }}
                  initial={{ left: `${((1775 - 1380) / 492) * 100}%` }}
                  animate={{
                    left: `${(((step >= 12 ? 1385 : 1775) - 1380) / 492) * 100}%`,
                  }}
                  transition={{ duration: step >= 12 ? 0.5 : 0, ease }}
                >
                  Cancel
                </motion.span>
                {/* Create Work Order: appears once the details have finished filling (step 12) */}
                {step >= 12 && (
                  <motion.span
                    className="absolute flex items-center justify-center gap-[0.5em] overflow-hidden whitespace-nowrap rounded-lg bg-[#0c78b8] text-[1.1cqw] font-semibold text-white"
                    style={{
                      left: `${((1490 - 1380) / 492) * 100}%`,
                      width: `${(376 / 492) * 100}%`,
                      top: `${(10 / 60) * 100}%`,
                      height: `${(42 / 60) * 100}%`,
                    }}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{
                      opacity: 1,
                      scale: step >= 13 ? [1, 0.94, 1] : 1,
                    }}
                    transition={{
                      opacity: { duration: 0.35 },
                      scale: step >= 13 ? { duration: 0.3 } : { duration: 0.35, ease },
                    }}
                  >
                    {step >= 13 ? (
                      <Loader2 className="h-[1.2em] w-[1.2em] animate-spin" />
                    ) : (
                      <ClipboardList className="h-[1.2em] w-[1.2em]" />
                    )}{" "}
                    Create Work Order
                  </motion.span>
                )}
              </motion.div>

              {/* Upload, on the left next to "Read again". After the click it shows a loader (step 10),
                  and it fades away when the details start filling the table (step 11). */}
              <motion.span
                aria-hidden
                className="pointer-events-none absolute z-10 flex items-center justify-center gap-[0.5em] overflow-hidden whitespace-nowrap rounded-lg bg-[#0c78b8] text-[1.1cqw] font-semibold text-white"
                style={{
                  left: `${(MAIN_BTN.x / IMG_W) * 100}%`,
                  top: `${(MAIN_BTN.y / IMG_H) * 100}%`,
                  width: `${(MAIN_BTN.w / IMG_W) * 100}%`,
                  height: `${(MAIN_BTN.h / IMG_H) * 100}%`,
                }}
                initial={false}
                animate={{
                  opacity: step >= 11 ? 0 : 1,
                  scale: step >= 11 ? 0.9 : 1,
                }}
                transition={{ duration: step >= 11 ? 0.4 : 0, ease: "easeOut" }}
              >
                {step >= 10 ? (
                  <Loader2 className="h-[1.2em] w-[1.2em] animate-spin" />
                ) : (
                  <Upload className="h-[1.2em] w-[1.2em]" />
                )}{" "}
                Upload
              </motion.span>

              {/* Order table: covers the screenshot's empty rows, then fills in one by one (step 11) */}
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-10"
              >
                <div
                  className={`absolute bg-[#fbfcfd] ${DULL}`}
                  style={{
                    left: `${(TABLE.x / IMG_W) * 100}%`,
                    top: `${(TABLE.y / IMG_H) * 100}%`,
                    width: `${(TABLE.w / IMG_W) * 100}%`,
                    height: `${(TABLE.h / IMG_H) * 100}%`,
                  }}
                />
                {/* After the scan the empty fields appear first, then all the details come in
                    together: one reveal that slides down from the top */}
                {[false, true].map((details) => {
                  const on = step >= 11;
                  const hidden = details
                    ? { opacity: 0, y: "-1%", clipPath: "inset(0 0 100% 0)" } // small slide: values stay in their fields
                    : { opacity: 0, y: "0%", clipPath: "inset(0 0 0% 0)" };
                  return (
                    <motion.div
                      key={details ? "details" : "fields"}
                      className="absolute inset-0"
                      initial={hidden}
                      animate={on ? { opacity: 1, y: "0%", clipPath: "inset(0 0 0% 0)" } : hidden}
                      transition={{
                        duration: on ? (details ? FILL_TIME : FIELDS_TIME) : 0,
                        delay: on && details ? FIELDS_TIME : 0,
                        ease: details ? "linear" : "easeInOut",
                      }}
                    >
                  {fillRows.map((row, ri) => {
                    return (
                      <Fragment key={ri}>
                        {/* checkbox + delete button */}
                        {!details && (
                          <>
                        <span
                          className="absolute flex items-center justify-center rounded-[2px] bg-[#1d6fe0] text-[0.7cqw] leading-none text-white"
                          style={box(496, ri, 16, 16)}
                        >
                          ✓
                        </span>
                        <span
                          className={`absolute flex items-center justify-center rounded-lg bg-red-50 ${"group" in row ? "opacity-40" : ""}`}
                          style={box(1805, ri, 43)}
                        >
                          <Trash2 className="h-[45%] w-[40%] text-red-400" />
                        </span>
                          </>
                        )}

                        {"group" in row ? (
                          <>
                            {!details && (
                            <span
                              className="absolute rounded-md border border-teal-200 bg-[#f4fffd]"
                              style={box(541, ri, 1022)}
                            />
                            )}
                            {details && (
                              <>
                            <span
                              className="absolute flex items-center pl-[1.2%] text-[1.05cqw] font-medium text-slate-800"
                              style={box(541, ri, 1000)}
                            >
                              {row.group}
                            </span>
                            <span
                              className="absolute flex items-center justify-center text-[0.78cqw] font-semibold text-teal-700"
                              style={box(1575, ri, 215)}
                            >
                              {row.count}
                            </span>
                              </>
                            )}
                          </>
                        ) : (
                          COLS.map(([x, w], ci) => (
                            <Fragment key={ci}>
                              {!details && (
                                <span
                                className="absolute rounded-md border border-slate-200 bg-white"
                                style={box(x, ri, w)}
                              />
                              )}
                              {details && row.cells[ci] && (
                                <span
                                  className="absolute flex items-center justify-center text-[1.05cqw] font-medium text-slate-800"
                                  style={box(x, ri, w)}
                                >
                                  {row.cells[ci]}
                                </span>
                              )}
                            </Fragment>
                          ))
                        )}
                      </Fragment>
                    );
                  })}
                    </motion.div>
                  );
                })}
              </motion.div>

              {/* 10 — small loader in the middle of the table while the photo is scanned */}
              {step === 10 && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute z-20 flex items-center justify-center"
                  style={{
                    left: imgPct(TABLE.x, IMG_W),
                    top: imgPct(TABLE.y, IMG_H),
                    width: imgPct(TABLE.w, IMG_W),
                    height: imgPct(TABLE.h, IMG_H),
                  }}
                >
                  <Loader2 className="h-[4cqw] w-[4cqw] animate-spin text-[#0c78b8]" />
                </div>
              )}

              {/* 10 — Scan of the PHOTO section after Upload is clicked */}
              {step === 10 && (
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute z-20 overflow-hidden rounded-lg"
                  style={{
                    left: "1.2%",
                    top: "15%",
                    width: "23.8%",
                    height: "74%",
                  }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 1, 0] }}
                  transition={{ duration: 3.8 - stepCut / 1000, times: [0, 0.08, 0.92, 1] }}
                >
                  {/* soft tint while scanning */}
                  <div className="absolute inset-0 bg-[#33a8d9]/[0.07]" />
                  {/* corner brackets */}
                  <span className="absolute left-1 top-1 h-3 w-3 rounded-tl border-l-2 border-t-2 border-[#0c78b8]" />
                  <span className="absolute right-1 top-1 h-3 w-3 rounded-tr border-r-2 border-t-2 border-[#0c78b8]" />
                  <span className="absolute bottom-1 left-1 h-3 w-3 rounded-bl border-b-2 border-l-2 border-[#0c78b8]" />
                  <span className="absolute bottom-1 right-1 h-3 w-3 rounded-br border-b-2 border-r-2 border-[#0c78b8]" />
                  {/* sweeping scan line with trailing glow */}
                  <motion.div
                    className="absolute inset-x-0 h-14 -translate-y-full bg-gradient-to-b from-transparent to-[#33a8d9]/35"
                    initial={{ top: "0%" }}
                    animate={{ top: ["0%", "100%", "0%", "100%"] }}
                    transition={{
                      duration: 3.4 - stepCut / 1000,
                      delay: 0.2,
                      ease: "easeInOut",
                    }}
                  >
                    <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#33a8d9] shadow-[0_0_14px_4px_rgba(51,168,217,0.6)]" />
                  </motion.div>
                </motion.div>
              )}

              {step >= 9 && step < 12 && (
                <>
                  <motion.svg
                    viewBox="0 0 100 100"
                    className="pointer-events-none absolute z-20 -ml-[2px] -mt-[2px] h-5 w-5 drop-shadow-md md:h-6 md:w-6"
                    initial={{ left: "55%", top: "55%", opacity: 0 }}
                    animate={{
                      left: MAIN_BTN_CLICK,
                      top: "93%",
                      opacity: 1,
                      scale: [1, 1, 0.85, 1],
                    }}
                    transition={{
                      duration: 1.4,
                      ease: "easeInOut",
                      scale: { delay: 1.4, duration: 0.3 },
                    }}
                  >
                    <ArrowShapes />
                  </motion.svg>
                  <motion.span
                    className="pointer-events-none absolute top-[91.4%] z-20 h-[5.2%] rounded-lg border-2 border-slate-500"
                    style={{ left: imgPct(MAIN_BTN.x, IMG_W), width: imgPct(MAIN_BTN.w, IMG_W) }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 0, 1, 0], scale: [1, 1, 1, 1.35] }}
                    transition={{ duration: 1.9, times: [0, 0.7, 0.75, 1] }}
                  />
                </>
              )}
              {/* 12 — Create Work Order appears on the right first, then the cursor moves over and clicks it */}
              {/* 12 — second click: the button now reads "Create Work Order" */}
              {step >= 12 && (
                <>
                  <motion.svg
                    viewBox="0 0 100 100"
                    className="pointer-events-none absolute z-20 -ml-[2px] -mt-[2px] h-5 w-5 drop-shadow-md md:h-6 md:w-6"
                    initial={{ left: MAIN_BTN_CLICK, top: "93%", opacity: 1, scale: 1 }}
                    animate={{
                      left: "88.5%",
                      top: "93%",
                      scale: step >= 13 ? [1, 0.82, 1] : 1,
                    }}
                    transition={{
                      // Waits for Create Work Order to appear, then moves to it and arrives just before the click (step 13)
                      left: { duration: 0.8, delay: 0.5, ease },
                      scale: { duration: 0.3 },
                    }}
                  >
                    <ArrowShapes />
                  </motion.svg>
                  {/* 13 — click effect, together with the loader */}
                  {step >= 13 && (
                    <motion.span
                      className="pointer-events-none absolute left-[79.1%] top-[91.4%] z-20 h-[5.2%] w-[20%] rounded-lg border-2 border-slate-500"
                      initial={{ opacity: 1, scale: 1 }}
                      animate={{ opacity: 0, scale: 1.35 }}
                      transition={{ duration: 0.7, ease: "easeOut" }}
                    />
                  )}
                </>
              )}
            </motion.div>
            {/* The selected order source follows the existing reveal, scan, and extraction motion. */}
            <div className="absolute inset-0 z-10">
              {(mode === "tracking" || uploadType === "image") && (
                <GlowCard
                  show={step >= 2}
                  label="Text Dimensions Image"
                  hideLabel={step >= 4}
                  landed={step >= 6}
                  fit={1}
                  flush
                  imageFit="cover"
                  pose={
                    mode === "order"
                      ? step >= 6
                        ? NOTE_STACK.panel
                        : step >= 4
                          ? NOTE_STACK.top
                          : NOTE_STACK.row
                      : step >= 6
                        ? NOTE_PANEL
                        : step >= 4
                          ? NOTE_LEFT
                          : NOTE_ROW
                  }
                  row={mode === "order" ? NOTE_STACK.row : NOTE_ROW}
                  src="/images/ai-order/handwritten-note.png"
                  alt="Handwritten glass order note with sizes and thickness"
                  width={354}
                  height={386}
                />
              )}
              {(mode === "tracking" || uploadType === "diagram") && (
                <GlowCard
                  show={step >= (mode === "order" ? 2 : 3)}
                  label="Diagram Dimensions Image"
                  hideLabel={step >= 4}
                  landed={step >= (mode === "order" ? 6 : 7)}
                  fit={mode === "order" ? 1 : 0.5}
                  flush={mode === "order"}
                  imageFit="cover"
                  pose={
                    mode === "order"
                      ? step >= 6
                        ? SKETCH_STACK.panel
                        : step >= 4
                          ? SKETCH_STACK.top
                          : SKETCH_STACK.row
                      : step >= 7
                        ? SKETCH_PANEL
                        : step >= 4
                          ? SKETCH_LEFT
                          : SKETCH_ROW
                  }
                  row={mode === "order" ? SKETCH_STACK.row : SKETCH_ROW}
                  src="/images/ai-order/door-sketch.png"
                  alt="Hand-drawn glass door sketch with dimensions"
                  width={1154}
                  height={1600}
                />
              )}
            </div>
          </motion.div>

          {/* Work Orders screen: slides in from the right once the upload screen has gone */}
          {mode === "order" && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute z-0 rounded-full blur-2xl"
              style={{
                left: "4%",
                bottom: "-4%",
                width: "92%",
                height: "16%",
                background:
                  "radial-gradient(closest-side, rgba(96,190,255,0.75), rgba(29,143,225,0.35) 55%, transparent)",
              }}
              initial={{ opacity: 0, scaleX: 0.82 }}
              animate={
                tilted
                  ? { opacity: 0.8, scaleX: 1.04 }
                  : { opacity: 0, scaleX: 0.82 }
              }
              transition={{
                duration: 0.9,
                delay: tilted && !reduce ? tiltTime - 0.9 : 0,
                ease,
              }}
            />
          )}
          <motion.div
            aria-hidden={step < 14}
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
            initial={{ opacity: 0, x: "35%" }}
            animate={
              step >= 14
                ? {
                    opacity: 1,
                    x: "0%",
                  }
                : {
                    opacity: 0,
                    x: "35%",
                  }
            }
            transition={{
              duration: step >= 14 ? 1.2 : 0,
              ease,
            }}
          >
            {/* mirror reflection on the floor below the tilted screen */}
            {mode === "order" && fillHeight && (
              <div
                ref={reflectRef}
                className="absolute w-[96%]"
                style={{ aspectRatio: "1919 / 945", transformOrigin: "0 0" }}
              >
                <motion.div
                  aria-hidden
                  className="absolute inset-0 overflow-hidden rounded-2xl [container-type:inline-size]"
                  style={{
                    maskImage: REFLECT_MASK,
                    WebkitMaskImage: REFLECT_MASK,
                    filter: "blur(1.5px)",
                  }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: tilted ? 1 : 0 }}
                  transition={{
                    duration: tilted && !reduce ? 0.9 : 0,
                    delay: tilted && !reduce ? tiltTime - 0.9 : 0,
                    ease: "easeOut",
                  }}
                >
                  <Image
                    src={WORK_ORDERS_FINAL}
                    alt=""
                    width={2436}
                    height={1200}
                    unoptimized
                    className="block h-full w-full"
                  />
                </motion.div>
              </div>
            )}
            <div
              ref={panelRef}
              className="relative w-[96%] shrink-0"
              style={{ aspectRatio: "1919 / 945", transformOrigin: "0 0" }}
            >
            <motion.div
              className="absolute inset-0 overflow-hidden border border-slate-200 bg-white [container-type:inline-size]"
              style={{ borderRadius: "var(--panel-radius, 16px)" }}
              initial={{
                boxShadow: mode === "order" ? ORDER_FLAT_SHADOW : TRACKING_SHADOW,
              }}
              animate={{
                boxShadow:
                  mode === "tracking"
                    ? TRACKING_SHADOW
                    : tilted
                      ? TILT_SHADOW
                      : ORDER_FLAT_SHADOW,
              }}
              transition={{ duration: tiltTime, ease }}
            >
              {/* zoom layer: zooms toward the kebab dropdown so its items are easy to read */}
              <motion.div
                className="absolute inset-0"
                style={{ transformOrigin: "100% 44%" }}
                initial={{ scale: 1 }}
                animate={{ scale: step >= 19 ? 1 : step >= 17 ? ZOOM : 1 }}
                transition={{
                  duration: step >= 19 ? 0.9 : step >= 17 ? 1.2 : 0,
                  ease,
                }}
              >
                <Image
                  src="/images/ai-order/work-orders-full-hd.webp"
                  alt="Work Orders screen listing the work orders"
                  width={1919}
                  height={945}
                  sizes="(min-width: 768px) 1200px, 100vw"
                  unoptimized
                  className="block h-full w-full"
                />

                <OrdersTable step={step} />
                {mode === "order" && step < 17 && (
                  <div
                    aria-hidden
                    className="absolute left-[89.4%] top-[42%] z-30 h-[15%] w-[9.8%] bg-[#f8fafc]"
                  />
                )}
                {/* Final layout (screen tilted beside the text): a finished screenshot of the Work Orders
                    screen with the new order in place, faded in over the animated version above */}
                {mode === "order" && fillHeight && (
                  <motion.div
                    className="absolute inset-0 z-40"
                    initial={{ opacity: autoplay ? 0 : 1 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
                  >
                    <Image
                      src={WORK_ORDERS_FINAL}
                      alt="Work Orders screen with the new work order at the top of the list"
                      width={2436}
                      height={1200}
                      sizes="(min-width: 768px) 1200px, 100vw"
                      unoptimized
                      className="block h-full w-full"
                    />
                  </motion.div>
                )}

                {/* 16 — arrow rises from the bottom, glides to the kebab icon and clicks it */}
                {step >= 16 && step < 18 && (
                  <>
                    <motion.svg
                      viewBox="0 0 100 100"
                      className="pointer-events-none absolute z-20 -ml-[2px] -mt-[2px] h-5 w-5 drop-shadow-md md:h-6 md:w-6"
                      initial={{
                        left: "72%",
                        top: "104%",
                        opacity: 0,
                        scale: 1,
                      }}
                      animate={{
                        left: "97.7%",
                        top: "46.6%",
                        opacity: 1,
                        scale: [1, 1, 0.85, 1],
                      }}
                      transition={{
                        left: { duration: 1.5, ease },
                        top: { duration: 1.5, ease },
                        opacity: { duration: 0.3 },
                        scale: {
                          delay: 1.6,
                          duration: 0.4,
                          times: [0, 0.3, 0.6, 1],
                        },
                      }}
                    >
                      <ArrowShapes />
                    </motion.svg>
                    <motion.span
                      className="pointer-events-none absolute z-10 rounded-md border-2 border-slate-500"
                      style={{
                        left: "97%",
                        top: "44.9%",
                        width: "1.7%",
                        height: "3.3%",
                      }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0, 1, 0], scale: [1, 1, 1, 1.5] }}
                      transition={{
                        duration: 1.2,
                        delay: 1.5,
                        times: [0, 0.1, 0.2, 1],
                      }}
                    />
                  </>
                )}

                {/* 18 — arrow moves to "Print Scan Code" and clicks it */}
                {step >= 18 && (
                  <>
                    <motion.span
                      aria-hidden
                      className="pointer-events-none absolute z-10 rounded-md bg-sky-200/70 ring-1 ring-sky-400/60"
                      style={{
                        left: "90.2%",
                        top: "53.8%",
                        width: "7.8%",
                        height: "4.2%",
                      }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 1, 1] }}
                      transition={{ duration: 0.5, delay: 0.9 }}
                    />
                    <motion.svg
                      viewBox="0 0 100 100"
                      className="pointer-events-none absolute z-20 -ml-[2px] -mt-[2px] h-5 w-5 drop-shadow-md md:h-6 md:w-6"
                      initial={{
                        left: "97.7%",
                        top: "46.6%",
                        opacity: 1,
                        scale: 1,
                      }}
                      animate={{
                        left: "94%",
                        top: "56%",
                        scale: [1, 1, 0.85, 1],
                      }}
                      transition={{
                        left: { duration: 1, ease },
                        top: { duration: 1, ease },
                        scale: {
                          delay: 1.1,
                          duration: 0.4,
                          times: [0, 0.3, 0.6, 1],
                        },
                      }}
                    >
                      <ArrowShapes />
                    </motion.svg>
                  </>
                )}
              </motion.div>
              {/* glass sheen across the tilted screen */}
              {mode === "order" && (
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-40"
                  style={{
                    background:
                      "linear-gradient(115deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 26%, transparent 40%, transparent 72%, rgba(120,190,255,0.14) 100%)",
                  }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: tilted ? 1 : 0 }}
                  transition={{ duration: tilted ? tiltTime : 0, ease }}
                />
              )}
            </motion.div>
            </div>
          </motion.div>

          {/* 19 — single scan-code label opens over the Work Orders screen */}
          <motion.div
            aria-hidden={step < 19}
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: step >= 19 ? 1 : 0 }}
            transition={{ duration: step >= 19 ? 0.5 : 0 }}
          >
            <div className="absolute inset-x-[2%] inset-y-0 rounded-2xl bg-slate-900/50" />
            <motion.div
              className="relative w-[46%] overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]"
              style={{ aspectRatio: "1692 / 930" }}
              initial={{ scale: 0.82, y: 24, x: "0%" }}
              animate={
                step >= 21
                  ? { scale: 0.72, y: 0, x: "-62%" }
                  : step >= 19
                    ? { scale: 1, y: 0, x: "0%" }
                    : { scale: 0.82, y: 24, x: "0%" }
              }
              transition={{
                duration: step >= 21 ? 1.1 : step >= 19 ? 0.9 : 0,
                ease,
              }}
            >
              <Image
                src="/images/ai-order/scan-code-label-v2.png"
                alt="Scan-code label with barcode for the work order piece"
                width={1692}
                height={930}
                sizes="(min-width: 768px) 560px, 70vw"
                className="block h-full w-full"
              />
              {/* 20 — red laser sweeps across the barcode, then it flashes green (scanned) */}
              {step === 20 && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute overflow-hidden"
                  style={{
                    left: "7.4%",
                    top: "49%",
                    width: "85.6%",
                    height: "24%",
                  }}
                >
                  <motion.span
                    className="absolute top-[-6%] h-[112%] w-[0.9%] rounded-full bg-red-500 shadow-[0_0_14px_5px_rgba(239,68,68,0.7)]"
                    initial={{ left: "0%", opacity: 0 }}
                    animate={{
                      left: ["0%", "100%", "0%", "100%"],
                      opacity: [0, 1, 1, 0],
                    }}
                    transition={{ duration: 1.7, ease: "easeInOut" }}
                  />
                  <motion.span
                    className="absolute inset-0 bg-emerald-400/35"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 0, 1, 0] }}
                    transition={{ duration: 1.9, times: [0, 0.8, 0.88, 1] }}
                  />
                </div>
              )}
            </motion.div>

            {/* 21+ — Live Order Progress Tracking panel */}
            <motion.div
              aria-hidden={step < 21}
              className="absolute right-[4%] top-1/2 w-[52%] -translate-y-1/2 rounded-2xl bg-white p-[3%] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] [container-type:inline-size]"
              initial={{ opacity: 0, x: 60 }}
              animate={
                step >= 21 ? { opacity: 1, x: 0 } : { opacity: 0, x: 60 }
              }
              transition={{
                duration: step >= 21 ? 0.9 : 0,
                delay: step >= 21 ? 0.35 : 0,
                ease,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[3.3cqw] font-bold tracking-tight text-slate-900">
                  Live Order Progress Tracking
                </span>
                <span className="flex items-center gap-[1cqw] text-[2cqw] font-bold text-emerald-600">
                  <span className="relative flex h-[1.6cqw] w-[1.6cqw]">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-full w-full rounded-full bg-emerald-500" />
                  </span>
                  LIVE
                </span>
              </div>
              <div className="mt-[1%] text-[2.2cqw] text-slate-500">
                WO-20261118-114 &nbsp;·&nbsp; Piece 1/11 &nbsp;·&nbsp; ABC TUFF
              </div>

              {/* overall progress */}
              <div className="mt-[3%] flex items-center gap-[2%]">
                <div className="h-[1.6cqw] flex-1 overflow-hidden rounded-full bg-slate-200">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                    initial={{ width: "0%" }}
                    animate={{
                      width: `${step >= 21 ? Math.min(100, Math.max(0, step - 21) * 20 + 10) : 0}%`,
                    }}
                    transition={{ duration: step >= 21 ? 1 : 0, ease }}
                  />
                </div>
                <span className="w-[8cqw] text-right text-[2.6cqw] font-bold text-slate-800">
                  {step >= 21
                    ? Math.min(100, Math.max(0, step - 21) * 20 + 10)
                    : 0}
                  %
                </span>
              </div>

              {/* stages: done / in progress / waiting */}
              <ol className="mt-[3%]">
                {TRACK_STAGES.map((st, i) => {
                  const done = step >= 22 + i;
                  const active = !done && step >= 21 + i;
                  return (
                    <li
                      key={st.name}
                      className="relative flex items-center gap-[2.4%] py-[1.6%]"
                    >
                      {i < TRACK_STAGES.length - 1 && (
                        <span className="absolute left-[2.6cqw] top-[5.2cqw] h-[3.2cqw] w-[2px] -translate-x-1/2 bg-slate-200">
                          <motion.span
                            className="absolute inset-x-0 top-0 bg-emerald-500"
                            initial={{ height: "0%" }}
                            animate={{ height: done ? "100%" : "0%" }}
                            transition={{ duration: done ? 0.6 : 0 }}
                          />
                        </span>
                      )}
                      <span
                        className={`relative z-10 flex h-[5.2cqw] w-[5.2cqw] shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-500 ${
                          done
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : active
                              ? "border-sky-500 bg-sky-50 text-sky-600"
                              : "border-slate-300 bg-white text-slate-300"
                        }`}
                      >
                        {done ? (
                          <Check className="h-[60%] w-[60%]" strokeWidth={3} />
                        ) : active ? (
                          <Loader2 className="h-[60%] w-[60%] animate-spin" />
                        ) : (
                          <span className="text-[2.2cqw] font-bold">
                            {i + 1}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-[2.9cqw] font-semibold leading-tight ${
                            done || active ? "text-slate-900" : "text-slate-400"
                          }`}
                        >
                          {st.name}
                        </span>
                        <span className="block text-[2.1cqw] leading-tight text-slate-500">
                          {st.note}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 text-[2.3cqw] font-semibold ${
                          done
                            ? "text-emerald-600"
                            : active
                              ? "text-sky-600"
                              : "text-slate-300"
                        }`}
                      >
                        {done ? st.time : active ? "In progress…" : "Waiting"}
                      </span>
                    </li>
                  );
                })}
              </ol>

              {/* final state */}
              <motion.div
                className="mt-[2%] flex items-center gap-[1.2cqw] border-t border-slate-200 pt-[2.4%] text-[2.7cqw] font-bold text-emerald-600"
                initial={{ opacity: 0, y: 6 }}
                animate={
                  step >= 26 ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }
                }
                transition={{ duration: step >= 26 ? 0.6 : 0 }}
              >
                <Check className="h-[3.4cqw] w-[3.4cqw]" strokeWidth={3} />{" "}
                Order processed · Ready for dispatch
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
