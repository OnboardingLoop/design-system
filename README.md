# The OnboardingLoop Design System

The design system the OnboardingLoop method is built with, open for anyone
to build with: the base components, the product components (the agent launcher,
the conversation, cards, charts, the workspace shell), the design tokens, and a
working demo that puts all of it on screen with five sample products.

Use it to build your own product, or your clients' products.

This repository is a COPY. It is cut from OnboardingLoop's workshop by a command,
one commit per copy, and it works on its own: nothing here reaches back to the
workshop to build or to run.

| | |
|---|---|
| This copy | `2026-12-15-66c98c7` |
| Cut on | 2026-12-15 |
| Files | 170 |

## Run it

```bash
npm ci
npm run dev
```

Then open **http://localhost:5173/demo.html**

Node 22 or newer. To move a server to another port, put `STYLEGUIDE_PORT=`
in a file named `.env.local` at the root.

## What is here

| Folder | Files | What it is |
|---|---|---|
| `components/base/` | 19 | the design system's atoms: button, input, select, icon |
| `components/product/` | 81 | its product pieces: launcher, conversation, cards, charts, the workspace shell |
| `lib/` | 5 | helpers the components share |
| `styleguide/src/presets/` | 27 | the demo's contents, and the kit a demo is assembled from (files starting with _) |
| `styleguide/src/client-records/` | 1 | the brand each build wears: color, font, agent, logo |
| `styleguide/src/` | 37 | the demo's renderer |
| `styleguide/public/` | 8 | images and avatars the demo shows |

## Use the components in your own project

The library is source code, not a package: you copy it into your project and
own it from there.

1. **Get the code.** On this page, click **Code**, then **Download ZIP**. Or
   clone the repository.
2. **Copy four things** into the root of your project: the folders
   `components/` and `lib/`, and the files `tokens.css` and `theme.css`.
3. **Install what the components use:**

   ```bash
   npm install @base-ui/react @tabler/icons-react class-variance-authority clsx tailwind-merge tw-animate-css lottie-web
   ```

4. **Point `@/` at your project's root.** The components import each other as
   `@/components/...` and `@/lib/...`, the same alias shadcn/ui uses. In
   `tsconfig.json`, set `"paths": { "@/*": ["./*"] }`, and give your bundler
   the same alias (in Vite, `resolve.alias`).
5. **Load the theme once, then use a component:**

   ```tsx
   import "./theme.css"
   import { Button } from "@/components/base/button"
   ```

It expects React 19 and Tailwind v4. The brand is neutral on purpose: set
`--brand` (and nothing else) to re-skin every component, light and dark.

The animated drawings (the doodles, and the bulb that shows while the agent
thinks) are licensed artwork and are not included. The components that show
them still work: a doodle's spot stays empty, and the thinking bubble shows
its words alone.

Not sure where to start? Run the demo and open the screen closest to what you
are building: every piece on it is a component in this repository.


## Build and host it

```bash
npm run build          # writes styleguide/dist
```

Any static host serves the output. On Vercel: framework Vite, output directory
`styleguide/dist`.

## How changes travel

**From OnboardingLoop to here:** a new copy arrives as one commit on `main`,
tagged with its version. It replaces every file.

**From here to OnboardingLoop:** open a pull request on this repository. The
files sit at the same paths in the workshop, so an accepted change is carried
over as it is and comes back with the next copy. Please do not push to `main`
directly: a copy will not overwrite work it does not know about, it stops, and
somebody then has to sort the two apart by hand.

**Files written by the copy command** are replaced on every copy, so describe a
change to one of them instead of sending a patch:

- `.gitignore`
- `LICENSE.md`
- `README.md`
- `components/product/conversation.tsx`
- `components/product/doodle.tsx`
- `package.json`
- `styleguide/index.html`
- `styleguide/src/client-records/index.ts`
- `styleguide/src/demo.css`
- `styleguide/src/presets/index.ts`
- `vite.config.ts`
- `copy.json`

## License

See LICENSE.md.
