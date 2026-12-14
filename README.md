# AURELIA ESTATES

A premium luxury-villa landing page built with React, Vite and Motion.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Local cinematic image sequence

The `public/` directory contains 300 JPEG frames used by the scroll-driven hero animation:

- `ezgif-frame-001.jpg` through `ezgif-frame-300.jpg`

These assets are intentionally ignored by Git through `.gitignore`, as requested. This means they are available when running locally from this ZIP, but they will NOT be included in a GitHub Pages deployment unless you provide them to the deployment build or host them externally and update the frame URLs.

For a working public deployment, choose one:
1. Store the frames in an external media/CDN bucket and update `frameSource()` and the three property image URLs in `src/main.jsx`; or
2. Remove the public-image ignore rule and commit the frames (large repository footprint).

Do not deploy before resolving this media-hosting requirement. A code-only deployment will build but the sequence and property images will return 404.

## Notes

- The enquiry form is frontend-only and does not send or store personal data.
- Property names, specifications and locations are illustrative sample content.
- Google Fonts are loaded from Google Fonts at runtime.
- The hero uses the supplied 300-frame image sequence and advances with page scroll.
