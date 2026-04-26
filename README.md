# Visual Demo

An interactive React Three Fiber cloud-vortex visualization. The scene renders a particle-based cloud blanket, samples colors from `src/background-image.jpg`, and uses that image as the page background.

## Prerequisites

This project is built with Vite, React, TypeScript, Three.js, React Three Fiber, and Drei. On macOS, install the required system tooling with Homebrew:

```sh
brew install node
```

`node` includes `npm`, which is used to install and run the JavaScript dependencies.

The local development environment used while writing this README had:

```sh
node --version
# v25.9.0

npm --version
# 11.12.1

brew --version
# Homebrew 5.1.7
```

Other recent Node versions should work, but using the Homebrew `node` formula is the simplest setup path.

## Install

From the project root:

```sh
npm install
```

The app expects this image file to exist:

```text
src/background-image.jpg
```

Vite will bundle that image for the background and the app will sample it in the browser to build a 32-color particle palette.

## Run Locally

Start the Vite dev server:

```sh
npm run dev
```

Then open the local URL printed by Vite, usually:

```text
http://localhost:5173/
```

## Scripts

```sh
npm run dev
```

Runs the development server with hot reload.

```sh
npm run build
```

Type-checks the project and builds the production bundle into `dist/`.

```sh
npm run lint
```

Runs ESLint across the project.

```sh
npm run preview
```

Serves the production build locally after `npm run build`.

## Main Dependencies

Runtime dependencies:

- `react`
- `react-dom`
- `three`
- `@react-three/fiber`
- `@react-three/drei`

Development dependencies:

- `vite`
- `typescript`
- `eslint`
- `@vitejs/plugin-react`
- React and Node TypeScript type packages

## Controls

- Left-drag: orbit the camera
- Scroll wheel or middle-drag: zoom
- Right-drag: move the camera forward/backward while the right button is held

## Notes

The cloud is a point-sprite particle system, not volumetric cloud rendering. Particle positions are updated every frame to spiral inward toward the center vertex, then recycle back to the outer edge when they reach the core.
