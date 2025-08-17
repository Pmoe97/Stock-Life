# Stock Trader Life Sim

This is a mobile-first stock/life-sim game built as a custom web app. It features a simulated stock and crypto market, a persistent player state, and a "fake phone OS" interface. The simulation continues while the app is closed, with time catching up on resume.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Features](#features)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running the Development Server](#running-the-development-server)
  - [Building for Production](#building-for-production)
- [Building for Android (with Capacitor)](#building-for-android-with-capacitor)
- [Game Concepts](#game-concepts)
  - [The Simulation Engine](#the-simulation-engine)
  - [Time Control](#time-control)
  - [Markets](#markets)
  - [Debt](#debt)
- [Project Structure](#project-structure)
- [Post-MVP Notes](#post-mvp-notes)
  - [Anti-Cheat](#anti-cheat)

## Tech Stack

- **Language**: TypeScript (strict mode)
- **Framework/Bundler**: Vite + React
- **State Management**: Zustand
- **Database**: Dexie.js (on top of IndexedDB)
- **Background Simulation**: Web Worker
- **Styling**: Single CSS file (mobile-first, dark theme)
- **Packaging**: Capacitor (for Android)

## Features

- **Realistic-ish Markets**: Two markets (Stocks & Crypto) with different trading hours and volatility, driven by a Geometric Brownian Motion (GBM) model with regime switching.
- **Persistent World**: The game state (positions, cash, time) is saved locally using IndexedDB. The simulation catches up to the real world clock when you return, making your offline time matter.
- **Urgent Gameplay**: Start with a significant debt that accrues interest daily, creating a challenge to overcome.
- **Live UI**: A "fake phone OS" interface shows market data, your portfolio, and messages in real-time.
- **PWA Ready**: Can be installed to the home screen on supported devices.
- **Android Ready**: Can be packaged into a native Android app using Capacitor.

## Getting Started

### Prerequisites

- Node.js (v18.x or higher)
- npm or yarn

### Installation

1.  Clone the repository (or download and extract the source code).
2.  Install the dependencies:
    ```bash
    npm install
    ```

### Running the Development Server

To start the app in development mode with hot-reloading:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

### Building for Production

To create a production-ready build of the web app:

```bash
npm run build
```

The output will be in the `dist` folder. You can serve it locally using `npm run preview`.

## Building for Android (with Capacitor)

This project is pre-configured to be wrapped in a native Android app.

### Prerequisites for Android

- [Android Studio](https://developer.android.com/studio) installed and configured.
- The `npx` command-line tool (comes with npm).

### Steps

1.  **Build the Web App**: First, create the production build of your web assets.
    ```bash
    npm run build
    ```

2.  **Initialize Capacitor**: This step only needs to be done once. It adds the native platforms to your project.
    ```bash
    npx cap add android
    ```
    This creates an `android` directory in your project root.

3.  **Sync Web Assets**: Every time you build your web app for production, you need to sync the assets with your native project.
    ```bash
    npx cap sync
    ```

4.  **Open in Android Studio**:
    ```bash
    npx cap open android
    ```
    This will open the native Android project in Android Studio. From there, you can use the standard Android development workflow to build, test, and deploy your app to an emulator or a physical device.

## Game Concepts

### The Simulation Engine

The core of the game is a market simulation that runs in a background Web Worker. This ensures the main UI thread remains smooth. The engine simulates price movements, news events, and AI trader behavior.

### Time Control

- The game time advances based on wall-clock time.
- When the app is closed, it records the timestamp. Upon reopening, it calculates the elapsed time and fast-forwards the simulation.
- Catch-up is capped at 120 simulated days to prevent extreme scenarios.
- You can control the speed of the simulation while the app is open (Paused, 1x, 5x, 20x).

### Markets

- **Stocks**: ~120 tickers across 7 sectors. Open 09:30 - 16:00 on weekdays.
- **Crypto**: ~12 assets, trading 24/7 with higher volatility.

### Debt

- **Default**: You start with a **$25,000** loan from "The Bank" at **20% APR**, with interest calculated and applied daily.
- **Payments**: The first payment is due in 7 simulated days.
- **Consequences**: Missing payments will result in penalty fees and threatening messages.

## Project Structure

The repository is organized to maintain a clean separation between the simulation engine, the UI, and shared data types.

```
stocktrader-sim/
├── public/
├── src/
│   ├── app/      # React components, routes, UI logic
│   ├── db/       # Dexie database setup
│   ├── engine/   # Web Worker simulation engine
│   ├── lib/      # General utility functions
│   ├── shared/   # Shared types between UI and Engine
│   └── state/    # Zustand global state store
├── package.json
└── README.md
```

## Post-MVP Notes

### Anti-Cheat

To prevent players from cheating by changing their system clock, a future version could implement an HMAC-seeded chain for time progression. The server (or a trusted initial state) would provide a secret seed. Each simulation step would use the previous step's hash and the time delta to generate the next state's hash. This makes it computationally infeasible to tamper with the timeline without invalidating the state. This is not implemented in the current version.
