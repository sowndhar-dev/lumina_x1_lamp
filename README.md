# Lumina X1 — 3D Lamp Configurator

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://speedy-bismuth-gejjkuw.tmp.now)

**[Open Live 3D Configurator →](https://speedy-bismuth-gejjkuw.tmp.now)**

![Lumina X1 Hero Render](renders/lumina_x1_hero.png)

An interactive, full-screen 3D web configurator for the **Lumina X1** architectural desk lamp.

## Workflow

- **CAD Modeling:** Designed in **SolidCraft**
- **Studio Rendering & Export:** Rendered and exported to `.glb` in **Blender**
- **3D Web App:** Built with **Three.js** (vanilla HTML/CSS/JS)
- **Live Hosting:** Deployed on **Vercel**

## Features

- **Power On / Off:** Toggles the lamp's internal light source and diffuser emission in real time.
- **Brightness Dimmer:** Smoothly adjusts intensity from 5% to 100%.
- **Color Temperature:** Continuous 2700K–6500K slider plus quick **Warm**, **Neutral**, and **Daylight** presets.
- **Studio Environments:** Switch between **Dark**, **Warm**, and **Light** studio backdrops.
- **Camera Controls:** Orbit, zoom, **Reset / Front / Side / Top** presets, and **Auto** rotate.

## Renders & Technical Drawings

| Technical Drawing | SolidCraft WIP |
| :---: | :---: |
| ![Technical Drawing](renders/lumina_x1_drawing_dark.png) | ![SolidCraft WIP](renders/cadcraft_wip.png) |

## Project Structure

```text
lumina_x1_lamp/
├── index.html          # Main entry point (full-screen 3D configurator)
├── src/
│   ├── app.js          # Three.js scene, GLB loader, lighting & camera controls
│   └── styles.css      # Glassmorphic UI & theme styles
├── assets/
│   └── lumina_x1.glb   # Web-optimized 3D lamp model
├── cad/                # Source CAD & Blender files (.sc, .step, .dxf, .stl, .blend)
├── renders/            # Studio renders & technical drawings (.png, .pdf)
└── README.md
```

## Run Locally

Serve the root directory with any static HTTP server:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173` in your browser.
