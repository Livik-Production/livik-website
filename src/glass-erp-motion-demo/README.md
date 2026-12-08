# Glass ERP feature showcase — React + Framer Motion

A small, responsive Next.js-ready feature section based on the supplied layout sketch and reference images.

## Included
- Two offset image cards in the default state.
- Hover/focus reveals a centred play control.
- Clicking a card transitions into a focused demo state.
- The selected original image is shown beside a fading-in feature summary.
- "View both features" restores the two cards to their original positions.
- Switch between the two demos from the detail state.
- Responsive mobile layout and reduced-motion CSS support.

## Add to a Next.js project

1. Copy `components/GlassFeatureShowcase.tsx` and `components/glass-feature-showcase.css` into your project.
2. Copy the two files from `public/images/` into your project's `public/images/` folder.
3. Install Framer Motion:

   ```bash
   npm install framer-motion
   ```

4. Import and render the component in a page:

   ```tsx
   import GlassFeatureShowcase from "@/components/GlassFeatureShowcase";

   export default function Page() {
     return <GlassFeatureShowcase />;
   }
   ```

The component is a client component and uses local public image paths. It does not require any API or backend.

## Customisation
- Change the section copy in the `features` object near the top of `GlassFeatureShowcase.tsx`.
- Adjust card positions and sizes in `.feature-card-handwritten` and `.feature-card-diagram`.
- Change the palette using the CSS rules for `.glass-showcase`, `.glass-showcase-wrap`, and `.glass-kicker`.

The progress line is a visual preview cue, not a real AI processing operation. Connect your existing demo/video animation in the active state if you want the click to launch a real product walkthrough.
