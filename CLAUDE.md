# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start              # Start Expo dev server (requires dev client)
npm run android        # Build and run on Android device/emulator
npm run ios            # Build and run on iOS simulator
npm run web            # Run in browser via Expo web
```

No test or lint commands are configured.

## Architecture

A **React Native + Expo** app (bare workflow) targeting iOS, Android, and web from a single codebase. The app is a space/resource idle game rendered in **landscape orientation**.

**Entry flow:** `index.js` → `App.js` → feature components

**State:** `ores/useOres.js` is the only global state — it runs a `setInterval` (10 s tick) accumulating ore amounts per `ORES` rates defined in `ores/oreData.js`. The `amounts` object is passed as props from `App.js` to components that need it.

**Feature directories:**

| Dir | Contents |
|---|---|
| `background/` | `StarBackground2.jsx` — decorative star field |
| `ores/` | `oreData.js` (10 ore types with rates), `OreDisplay.jsx`, `useOres.js` |
| `planet/` | `Planet.jsx` (Lottie earth, tappable → ore modal), `PlanetDetail.jsx` |
| `solar/` | `SolarSystemButton.jsx` (button), `SolarSystemScreen.jsx` (full animated solar system modal) |
| `energy/` | `EnergyButton.jsx` (opens bottom-sheet WebView with 6 energy source cards) |

**Rendering approaches used per component:**
- `Planet.jsx` — `lottie-react-native` for the animated earth globe
- `SolarSystemScreen.jsx` — `react-native-svg` for sun/planet SVGs; `Animated` API for sun pulse and rotation; 33 ms `setInterval` for planet orbit positions
- `EnergyButton.jsx` — inline HTML/CSS/JS string rendered in a `react-native-webview` `WebView`
- `WindTurbine.jsx` — WebView with CSS keyframe SVG; **not used anywhere**, leftover component

**Unused installed packages:** `react-native-reanimated`, `react-native-canvas`

## Notes

- TypeScript is configured (`tsconfig.json`) but all source files use `.js`/`.jsx` extensions.
- Native directories (`/android`, `/ios`) are present — this is the bare Expo workflow. Native config changes require a full rebuild.
- `assets/earth.json` is the Lottie animation file used by `Planet.jsx`.
- WebView `postMessage` in `EnergyButton` sends the selected energy source ID back to RN via `window.ReactNativeWebView.postMessage(id)`, but the `onSelect` prop is never passed in `App.js`, so selections are currently no-ops.
