<div align="center">

<a href="https://laveez.github.io/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://laveez.github.io/banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="https://laveez.github.io/banner-light.png">
    <img src="https://laveez.github.io/banner-dark.png" alt="Niko Muukkonen, full stack developer at Reaktor. Open laveez.github.io" width="560">
  </picture>
</a>

# laveez.github.io

The source of [laveez.github.io](https://laveez.github.io/): a welcome page, a one-page CV with a dust animation drawn on canvas, and a PDF of the CV, all from one JSON file.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
[![Node.js 22.22+ or 24.15+](https://img.shields.io/badge/Node.js-22.22%2B%20%7C%2024.15%2B-brightgreen?style=flat-square)](https://nodejs.org)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square)](https://react.dev)

</div>

---

### Contents

[Features](#features) · [Quick Start](#quick-start) · [Scripts](#scripts) · [How It Works](#how-it-works)

---

## Features

- **Welcome page**: one screen on any device, with links to the CV and the PDF
- **One-page CV** at `/cv`: all sections on one scrolling page under a slim bar with section links (`/cv#work`, `/cv#projects`, ...), and a menu on phones
- **Responsive design**: dark by default with a light theme switch; layouts from 320px phones to ultrawide monitors
- **Dust animation**: canvas dust that gathers into the name when the site opens, moves with the scroll and the pointer, builds the closing sentence, and carries the passage between the two pages; a pause button and `prefers-reduced-motion` stop it
- **Dynamic data**: all content comes from `data/resume.json`
- **PDF generation**: Puppeteer prints `/print`, the CV set for A4, to PDF
- **Link preview card and README banner**: Puppeteer screenshots `/profile-card` into `card-dark.png` and `card-light.png`, and into the photo-less `banner-dark.png` and `banner-light.png` shown above
- **CI/CD**: GitHub Actions lint, build, and deploy to GitHub Pages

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
| `npm run pdf:cover` | Generate the cover letter PDF from `/print-cover` (same file name as the resume PDF) |
| `npm run card` | Generate the link-preview card and README banner images (dark and light) via Puppeteer |
| `npm run preview` | Preview production build |

## How It Works

Resume data lives in `data/resume.json` (modified JSON Resume schema). The React app reads this file, and everything is plain React with its own CSS:

- `src/site/` holds the welcome page and the CV, with the dust effect in `src/site/dust/` (two canvases, no animation library).
- `src/site/paper/` holds `/print`, the CV set for A4, and `/print-cover`, the head of a cover letter.
- `src/site/card/` holds `/profile-card`, which `npm run card` turns into the link-preview and README images, and `src/site/tasks/` holds `/100-tehtavaa`, a checklist that prints on one A4 sheet. Both load on their own, as `/print` does.

Puppeteer opens `/print`, waits for the fonts, and prints it to PDF with the page size and margins its stylesheet sets.

GitHub Actions deploys on push to main: lint, build, generate PDF, and publish to GitHub Pages.

## License

[MIT](LICENSE)
