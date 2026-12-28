# Student OS

Gamified habits, academics, fitness and side projects for an engineering student. Everything is
stored in the browser (localStorage); there is no account or server.

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run lint
npm test           # unit tests for src/lib
npm run build && npm start   # production build, with the service worker
```

- `src/lib/types.ts`: data models. XP, levels, streaks and charts are always computed from them.
- `src/lib/store`: hooks, actions and selectors, all exported from `@/lib/store`.
- `src/components/ui`: UI kit, all exported from `@/components/ui`.
- `src/lib/storage/adapter.ts`: implement this to store data somewhere else.
- `node scripts/generate-icons.mjs`: rebuilds the PWA icons.
