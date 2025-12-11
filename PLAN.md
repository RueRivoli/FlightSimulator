### Mini Flight Tracker 3D — Plan

#### Objectifs
- Afficher le globe, le terrain et les positions de vols avec CesiumJS.
- Afficher un cockpit 3D minimaliste (ou un modèle d’avion) avec Three.js.
- Démarrer par une simulation de trajectoire, puis activer des données temps réel (OpenSky).
- UI sobre, moderne, professionnelle (icônes et couleurs discrets).

#### Stack recommandée (front-end)
- Framework: Next.js (React + TypeScript, App Router) — recommandé.
- 3D/Map: CesiumJS (globe/terrain/entités).
- 3D cockpit: Three.js (overlay).
- Optionnel: Resium (bindings React pour Cesium).
- State: Zustand (léger, simple).
- UI: Tailwind CSS + Radix UI.

Alternatives (si besoin):
- SvelteKit (DX/perf excellentes), Nuxt (Vue), Vite+React (SPA, sans SSR).

---

### Structure du projet
- `app/(globe)/page.tsx` — page principale.
- `components/CesiumGlobe.tsx` — montage du viewer Cesium + entités.
- `components/CockpitCanvas.tsx` — canvas Three.js en overlay transparent.
- `lib/cesium/setupCesium.ts` — init viewer, terrain, options.
- `lib/flight/simulateRoute.ts` — great-circle, altitudes, lissage.
- `lib/flight/trackPlayer.ts` — interpolation/horloge/synchronisation.
- `lib/realtime/opensky.ts` — normalisation des données OpenSky.
- `app/api/flight/route/route.ts` — API Next pour la simulation.
- `app/api/realtime/opensky/route.ts` — proxy Next vers OpenSky.
- `public/cesium/**` — assets Cesium copiés au build.

---

### Étapes

#### 1) Bootstrap
- Créer Next.js (App Router) + TypeScript.
- Installer: `cesium`, `three`, `zustand`, `tailwindcss`, `@radix-ui/react-*` (selon besoins).

#### 2) Configuration Cesium
- Copier `node_modules/cesium/Build/Cesium` vers `public/cesium` (script postinstall ou step build).
- Env:
  - `NEXT_PUBLIC_CESIUM_BASE_URL=/cesium`
  - `NEXT_PUBLIC_CESIUM_ION_TOKEN=<token>`
- `next.config.mjs`: exposer env publics, rules statiques si nécessaire.

#### 3) Globe & terrain
- `lib/cesium/setupCesium.ts`: créer `Viewer`, activer World Terrain (Ion), régler lighting/FXAA.
- `components/CesiumGlobe.tsx`: monter/démonter le viewer côté client, resize, `postRender` hook.

#### 4) Simulation de trajectoire (phase 1)
- `lib/flight/simulateRoute.ts`:
  - Calcul great-circle (Haversine + slerp).
  - `sampleTerrainMostDetailed` pour altitudes.
  - Lissage (Catmull-Rom / Hermite) + timestamps (vitesse constante).
- `app/api/flight/route/route.ts`: retourne waypoints `{time, lon, lat, alt}`.

#### 5) Avion & caméras
- Créer une entité avion (`Cesium.Entity`) avec modèle glTF léger (ou primitive stylisée).
- Orientation par quaternions (cap/assiette/roulis) à partir du vecteur vitesse.
- Caméras:
  - Third-person: offset orbit + damping.
  - Cockpit: caméra FPV dérivée de l’orientation.

#### 6) Cockpit Three.js (overlay)
- `components/CockpitCanvas.tsx`: canvas transparent au-dessus de Cesium.
- Instruments minimalistes: horizon artificiel, vitesse, altitude.
- Synchronisation: `viewer.scene.postRender` → tick Three.js (`requestAnimationFrame`).

#### 7) Temps réel OpenSky (phase 2)
- `app/api/realtime/opensky/route.ts`: proxy + rate-limit (1 req/s gratuit).
- `lib/realtime/opensky.ts`: normaliser positions; extrapolation courte; filtre exponentiel léger.
- Conversion en segments great-circle, mise à jour entité + smoothing.

#### 8) Contrôles UI
- Panneau discret (Radix + Tailwind):
  - Mode: Simulation / OpenSky.
  - Origine/Destination (IATA/ICAO) ou identifiant vol.
  - Toggles: cockpit on/off, caméra (3rd/FPV), vitesse lecture.

#### 9) Performance & qualité
- Découpler timestep logique et rendu.
- Throttling réseau (temps réel).
- Nettoyage ressources à l’unmount (handlers, textures, géométries).
- Détection de tab inactive (réduire fréquence).

#### 10) Tests
- Unitaires: interpolation, orientation (quaternions), great-circle.
- Intégration: endpoints API (simu et proxy).
- Smoke test: montage/démontage viewer.

#### 11) Déploiement
- Vercel (ou équivalent):
  - Variables: `NEXT_PUBLIC_CESIUM_ION_TOKEN`, `NEXT_PUBLIC_CESIUM_BASE_URL`.
  - Vérifier la livraison de `public/cesium`.
  - CORS pour proxy OpenSky.

---

### Diagramme (flux)

```mermaid
flowchart LR
  UI --> State(Zustand)
  State --> Cesium[CesiumViewer]
  State --> Three[ThreeCockpit]
  API[NextAPI] -->|simulateRoute| State
  OpenSky -->|REST(proxy)| API
  API -->|normalizedTrack| State
  Cesium -->|postRenderSync| Three
```

---

### Jalons

- [ ] Scaffold Next.js + TS + deps (Cesium/Three/Zustand/Tailwind/Radix)
- [ ] Copier assets Cesium + config env
- [ ] Viewer Cesium + terrain + éclairage
- [ ] Simulation great-circle + altitudes + lissage + API
- [ ] Entité avion + orientation + caméras (3rd/FPV)
- [ ] Cockpit Three.js (horizon/vitesse/altitude)
- [ ] Intégration OpenSky (proxy, lissage, live updates)
- [ ] UI de contrôles
- [ ] Optimisations/perf + tests
- [ ] Déploiement

---

### Notes pratiques
- Gestion secrets: ne pas exposer de token privé côté client (seulement les publics Ion); proxy pour OpenSky.
- Modèle d’avion glTF: privilégier un modèle low-poly (<100 KB) pour la perf.
- Accessibilité: contrastes réguliers, commandes clavier basiques pour la caméra FPV.


