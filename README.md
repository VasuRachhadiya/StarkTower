# Stark Tower — Interactive 3D 93-Floor Skyscraper

A personal interactive 3D React Three Fiber recreation of **Stark Tower** (above Grand Central Terminal at 200 Park Ave / MetLife footprint) featuring **3 subterranean levels (B3–B1) + 93 fully visitable floors (F01–F93)**, dynamic floor streaming, GPU instancing, 5 workable animated lift banks, real clickable doors (first click opens & enters inside, second click closes & exits outside), living NPCs & Avengers characters, Midtown Manhattan skyline landmarks, and a modular Blender (`bpy`) asset pipeline.

## Key Features
- **360° Interactive Architecture (`OneSoftwareOffice` Controls):** Smooth `OrbitControls` with dedicated **Pan / Move** hand toggle (`panMode`), scroll wheel zoom, left-drag 360° orbit or free pan in any direction, right-drag pan, `WASD`/Arrow keys navigation, and `Walk Floor` mode.
- **Real Interactive Doors:** Click any door on any floor (Main Lobby Entrance, Hidden Private Garage Blast Door, Exo-Suit Vault, Penthouse Landing Pad Sliding Glass, Resident Suites, Stairwells, etc.) to swing/slide it open and fly inside — click the door a second time to close and step back outside.
- **Hybrid Performance Pipeline:** Always-mounted exterior shell with instanced 93-floor plates & mullions, dynamic floor streaming (`activeFloor ± 1` + linked duplexes), local procedural IBL reflections (zero external CDN requests), and instanced desks/monitors/server racks/city buildings.
- **Workable 5-Bank Vertical Transit Core:**
  1. Public & Corporate Passenger Lifts (hard-capped at F55 with V.E.R.A. alert & capacity Easter egg)
  2. Restricted R&D & Executive Lifts (F55–F78)
  3. Private Express Penthouse Lift (Hidden Garage F01 ↔ F79–F93 + Director Override)
  4. Oversized Heavy-Duty Freight & Luggage Transfer Lift (B3–F93)
  5. Glass-Walled Tactical Security Lift (F50–F93)
  - Plus Emergency Lockdown mode and 3 concrete core stairwells (~1,728 instanced treads).
- **Global Privacy, Security & Legal Compliance (`/src/compliance/` & `/compliance/`):**
  - Central single-source config (`src/compliance/compliance.config.ts`) + `.env.example`
  - Zero cookies, zero trackers, zero external font/HDRI CDN calls, zero LLM API calls
  - Symmetrical DPDP / GDPR / CCPA consent banner with GPC auto-opt-out & persistent **Privacy Choices** modal
  - Public no-login legal routes: `/privacy-policy`, `/terms`, `/cookies`, `/grievance`, `/accessibility`, `/licenses`
  - Strict security headers in `vite.config.ts` and WCAG 2.1 AA focus/ARIA hygiene
- **Blender Python Asset Pipeline (`/blender_scripts/`):** Run the headless `bpy` scripts to export Draco-compressed `.glb` assets into `/public/models/`.

## Local Development
```powershell
npm install
npm run dev
```

## Production Build
```powershell
npm run build
npm run preview
```
