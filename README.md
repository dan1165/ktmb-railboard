# KTMB RailBoard 🚉

An elegant, real-time Malaysian Railways (Keretapi Tanah Melayu Berhad) status board, directory, and trip planner. KTMB RailBoard automatically pulls live open public transport GTFS static and real-time datasets published by the Ministry of Transport Malaysia, parsing routes, stations, schedules, and active trains to display an intuitive live-updating dashboard.

---

## 🎨 Visuals & Design Theme

- **Modern Aesthetics**: Built with a clean, high-contrast, professional Material 3 inspired layout centering readability.
- **Micro-interactions**: Uses custom transition physics via `motion` for fluid expansions, swaps, and filter triggers.
- **Aesthetic Pairings**: Features clean, modern type scales paired with monospace elements (`JetBrains Mono`) for train numbers, schedule departure times, and stats counters.

---

## 🚀 Key Features

1. **Live Active Board**: Displays today's departures and arrivals across major transport hubs.
2. **Interactive Filters**: Instant searching by destination hub, train number, and service tier category (ETS, Komuter, etc.).
3. **Trip Planner**: Easily query direct connections and intermediate stops between selected depots.
4. **Resilient Architecture**: Completely cloud-synchronized. If the government API is down, it displays real-time connection status labels (**API Online** / **API Offline**) with custom visual alert triggers instead of silent failures.

---

## 🛠️ Stack & Architecture

- **Frontend**: React 19, Tailwind CSS v4, Lucide React, and Motion.
- **Backend (API Proxy)**: Node.js, Express, and `adm-zip` for real-time decompression of governmental GTFS files.
- **Compiler/Bundler**: Vite (Frontend assets) & Esbuild (bundling `server.ts` into a standalone, lightning-fast CJS script inside `/dist/server.cjs` to bypass Node ESM relative path strictures).

---

## 💻 Local Setup & Development

### 1. Prerequisites
- **Node.js** v20.x or higher
- **npm** v10.x or higher

### 2. Install Dependencies
Clone or download this repository, change directories into the root folder, and run:
```bash
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env` and fill in your variables (if any are needed for custom external integration):
```bash
cp .env.example .env
```
*Note: The core live KTMB open feed does not require any API keys.*

### 4. Running the Development Server
This boots up the backend Express API wrapper and mounts the Vite dev server as middleware on **port 3000**:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to view the application with live reloading.

### 5. Production Build & Execution
To compile a minimized production deployment:
```bash
# Compile client-side static assets and bundle the server script
npm run build

# Start the compiled self-contained server
npm run start
```

---

## 🐳 Running with Docker

This project comes with a highly optimized, lightweight multi-stage Docker build file that automatically keeps build packages out of the final runtime runner image.

### 1. Build the Docker Image
```bash
docker build -t ktmb-railboard .
```

### 2. Run the Docker Container
Launch the container and map internal port 3000 to your host machine:
```bash
docker run -d \
  -p 3000:3000 \
  --name ktmb-railboard \
  --env-file .env \
  ktmb-railboard
```
The application will now be accessible at [http://localhost:3000](http://localhost:3000).

---

## 🔌 Core API Endpoints

- **`GET /api/status`**: Returns health checks and live synchronization stats with the Malaysian public transport server.
- **`GET /api/trains`**: Returns the parsed list of active live train services running today.
- **`POST /api/refresh`**: Triggers a manual background refresh sequence with the government GTFS server.
