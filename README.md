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

## Included media

`public/` contains the 300 JPEG frames used by the scroll-driven hero:

- `ezgif-frame-001.jpg` through `ezgif-frame-300.jpg`
- `aurelia-mark.svg` and `favicon.svg`

The hero sequence and property imagery use these local files. The JPG/PNG/WebP/AVIF and video ignore rules in `.gitignore` keep heavy media out of normal Git commits. The frames are included in this ZIP for local use.

**Deployment warning:** GitHub Actions will not receive ignored local media from a clean Git checkout. Before deploying, either host the frames and property imagery on a public media/CDN service and update the asset URLs, or deliberately provide the assets to the deployment workflow. A code-only deployment will not have these ignored files.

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
