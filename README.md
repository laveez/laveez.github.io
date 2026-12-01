<div align="center">

# laveez.github.io

**Personal website & resume**

React resume site: a welcome page, a one-page CV, a dust animation drawn on canvas, dark and light themes, and automated PDF generation.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-brightgreen?style=flat-square)](https://nodejs.org)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square)](https://react.dev)
[![MUI 9](https://img.shields.io/badge/MUI-9-007FFF?style=flat-square)](https://mui.com)

</div>

---

### Contents

[Features](#features) · [Quick Start](#quick-start) · [Scripts](#scripts) · [How It Works](#how-it-works)

---

## Features

- **Welcome page** — front page with links to the CV and the PDF; the CV lives at `/cv`
- **One-page CV** — all sections on one scrolling page under a slim bar with section links (`/cv#work`, `/cv#projects`, ...)
- **Responsive design** — dark by default with a light theme toggle; layouts from 320px phones to ultrawide monitors
- **Dust animation** — canvas dust that moves with the scroll and the pointer, builds the closing sentence, and carries the transition between the two pages; a pause button and `prefers-reduced-motion` stop it
- **Dynamic data** — resume content driven by a single JSON file
- **PDF generation** — Puppeteer renders a print-optimized view to PDF
- **Link preview card** — Puppeteer screenshots the `/profile-card` route into `card-dark.png` and `card-light.png`, plus a photo-less `banner-dark.png` and `banner-light.png` for READMEs
- **CI/CD** — GitHub Actions lint, build, and deploy to GitHub Pages

## Quick Start

```bash
git clone https://github.com/laveez/laveez.github.io.git
cd laveez.github.io
npm install
npm run dev
```

Opens at [localhost:5173](http://localhost:5173).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server |
| `npm run build` | Production build (copies 404.html for SPA routing and cv/index.html so `/cv` is a real page, not the 404 fallback) |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Run ESLint with auto-fix |
| `npm run pdf` | Generate resume PDF via Puppeteer |
| `npm run pdf:cover` | Generate cover-page PDF |
| `npm run card` | Generate the link-preview card and README banner images (dark and light) via Puppeteer |
| `npm run preview` | Preview production build |

## How It Works

Resume data lives in `data/resume.json` (modified JSON Resume schema). The React app reads this file and renders it twice:

- `src/site/` holds the welcome page and the CV: plain React components with their own CSS, and the dust effect in `src/site/dust/` (two canvases, no animation library).
- `src/components/` holds the print views, the link-preview card and `/100-tehtavaa`: Material-UI components with Framer Motion. They load as a separate chunk, so the two main pages do not carry those libraries.

A dedicated print view strips animations and applies a clean layout. Puppeteer navigates to the print route, waits for render, and saves the output as a downloadable PDF. Print CSS overrides ensure correct rendering regardless of animation state.

GitHub Actions deploys on push to main: lint, build, generate PDF, and publish to GitHub Pages.

## License

[MIT](LICENSE)
