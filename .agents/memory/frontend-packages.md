---
name: Frontend package install location
description: installLanguagePackages installs to root node_modules, causing React dual-instance errors in the frontend subdirectory.
---

## Rule

Always install frontend packages from within the `frontend/` directory:
```
cd frontend && npm install <package>
```

Never use the `installLanguagePackages` callback for this project's frontend packages — it installs to `/home/runner/workspace/node_modules` (root), which then conflicts with `frontend/node_modules/react` and causes "Invalid hook call / multiple React copies" errors at runtime.

**Why:** The project uses a monorepo-style layout with `backend/` and `frontend/` subdirectories. Vite runs from `frontend/`, so Node module resolution starts there. A root `node_modules/react` shadows the frontend's own React, producing two separate React dispatcher instances.

**How to apply:** Any time a new npm package is needed for the frontend, run `cd frontend && npm install <package>` via ShellExec, not `installLanguagePackages`.
