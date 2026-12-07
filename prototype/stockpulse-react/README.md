# STOCKPULSE React migration

This is the new React + TypeScript application workspace. The classic production prototype remains at `../stockpulse` while modules are migrated, so the existing Vercel project and operational flows are not replaced prematurely.

## Stack
- React 18 + TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- Lucide React

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Migration contract
1. Keep the classic app available until each module has a tested React equivalent.
2. Migrate one module at a time, preserving data models, local persistence, validations and user workflows.
3. Do not label demo data as live operational data.
4. Switch the existing Vercel project root only after feature parity and build verification.
5. The React workspace is currently an interactive design foundation; secondary modules are migration placeholders and are not yet feature-complete.
