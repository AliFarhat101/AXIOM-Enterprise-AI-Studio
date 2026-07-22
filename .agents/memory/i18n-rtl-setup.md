---
name: i18n + RTL setup
description: How i18next, Arabic RTL, and language persistence are wired in this project.
---

## i18next init
- Config lives in `frontend/src/i18n/index.ts`; imported in `main.tsx` before `App`
- Sets `document.documentElement.dir` and `lang` immediately on import (before React hydrates) using `localStorage.getItem('axiom-lang')`
- Also listens to `i18n.on('languageChanged', ...)` to update dir/lang and persist to localStorage
- Translation files: `src/i18n/en.json` and `src/i18n/ar.json`

## RTL layout strategy (Tailwind 3.4)
- Top-level `AppShell` flex container: `rtl:flex-row-reverse` flips sidebar to the right
- `AgentWorkspace` inner split (agent list + chat): `rtl:flex-row-reverse`
- Agent list sidebar uses `border-e` (logical end border) instead of `border-r`
- Agent list buttons use `text-start` instead of `text-left`
- Send button arrow: `rotate-90 rtl:-rotate-90`
- Markdown body blockquote: `border-s-2 ps-3` (logical start)

## Language passed to agent invoke
- `i18n.language` (the live value, not a React state) is passed as `language` param in `api.post('/api/agents/{id}/invoke', { message, language: i18n.language })`

**Why:** Using the live i18n.language directly (not React state) avoids stale closures and always reflects the current toggle selection without needing a useTranslation hook in the send callback.
