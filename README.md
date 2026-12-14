# AURELIA ESTATES

A responsive luxury-villa landing page built with React, Vite and Motion.

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Scroll-driven experience

The whole page is scroll-choreographed (Motion `useScroll` + Lenis smooth scrolling):

1. **Hero stage (~10 screens tall, pinned)** – one canvas scrubbed by scroll with three overlay scenes that cross-fade on the same progress value: *Arrival* (name, badge, four residence cards) → *Horizon* ("Where Elegance Meets the Ocean", feature panels, counting stats, drone fly-by) → *Depth* ("Luxury", dive through the surface into the reef).
2. Words of the brand statement light up as you scroll.
3. Residences – pinned horizontal gallery driven by vertical scroll.
4. Experience – image opens from a card to full-bleed while the steps switch.
5. Philosophy – zooming backdrop with line-by-line reveal.
6. Standard – cards stack and settle.
7. Contact + footer rise in on scroll.

## Hero media

`src/stage.js` plays the original 300 JPG frames when they exist and otherwise draws a built-in cinematic scene on canvas, so nothing breaks if they are missing.
Put `ezgif-frame-001.jpg` … `ezgif-frame-300.jpg` in `public/` and the site switches to them automatically (property cards use frames 75/150/225/300 as photos too).
The frames were **not** in the ZIP supplied, so the illustrated scene is what you get until you add them.

`.gitignore` still ignores jpg/png under `public/` (heavy media) but keeps the brand files: `aurelia-logo.png`, `aurelia-mark.png`, `aurelia-wordmark.png`, `favicon.png`.

## Page features

- Fixed responsive navigation with a Services dropdown and mobile menu.
- Scroll-controlled 300-frame cinematic hero with a bounded image cache for lower memory use.
- Floating featured-residence cards in the hero, adapted to a horizontal swipe rail on mobile.
- Three featured residence cards.
- Lifestyle and architecture section.
- Brand philosophy section.
- Four feature cards.
- Enquiry form with browser validation and demo-only success feedback.
- Font Awesome feature icons, reduced-motion support and keyboard focus styling.
- Relative Vite asset paths for project-site hosting.

## Assignment compliance

The landing page includes the Task 1 requirements: brand/navigation, Home/Features/Services/Contact navigation, Services dropdown, hero heading/tagline/CTA, feature cards, footer with copyright and legal/contact links, Google Fonts, hover effects and responsive layouts.

Property names and details are illustrative. The enquiry form is frontend-only and does not transmit or store submitted data.
