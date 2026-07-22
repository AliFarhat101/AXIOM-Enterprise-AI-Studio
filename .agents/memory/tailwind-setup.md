---
name: Tailwind CSS setup for this project
description: Tailwind v4 @tailwindcss/vite plugin failed to generate CSS in dev; v3 + PostCSS works reliably.
---

## Rule

Use **Tailwind CSS v3** (not v4) with PostCSS for this project.

**Working config:**
- `tailwindcss@3`, `autoprefixer`, `postcss` installed in `frontend/node_modules`
- `frontend/postcss.config.cjs` (must be `.cjs` because package.json has `"type": "module"`):
  ```js
  module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } }
  ```
- `frontend/tailwind.config.js` with `content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}']`
- `frontend/src/index.css`: `@tailwind base; @tailwind components; @tailwind utilities;`
- No tailwindcss plugin in `vite.config.ts`

**Why:** `@tailwindcss/vite` v4.3.3 with Vite v8 did not process the `@import "tailwindcss"` directive in dev mode — CSS was served but utility classes were not generated. Root cause unclear (likely Vite 8 + @tailwindcss/vite v4 incompatibility). Switching to v3 + PostCSS resolved immediately.
