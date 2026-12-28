# Woodland

One lakeshore, 15 weather scenes. Watch fireflies appear at dusk, step into a snowstorm, or leave the lake still in the moonlight.

**[Open Woodland](https://mesoohonie.github.io/woodland/)** · [Start the tour](https://mesoohonie.github.io/woodland/?tour=1) · [Download for offline use](https://github.com/MeSooHonie/woodland/archive/refs/heads/main.zip)

[![A wooded shoreline and its reflection at golden hour](images/golden-hour.webp)](https://mesoohonie.github.io/woodland/?scene=golden)

## Pick a season

| [![Summer lake](images/summer.webp)](https://mesoohonie.github.io/woodland/?scene=summer) | [![Fall colours](images/autumn.webp)](https://mesoohonie.github.io/woodland/?scene=autumn) | [![Snow-covered shoreline](images/winter.webp)](https://mesoohonie.github.io/woodland/?scene=snow) |
|:---:|:---:|:---:|
| [Summer sun](https://mesoohonie.github.io/woodland/?scene=summer) | [Autumn breeze](https://mesoohonie.github.io/woodland/?scene=autumn) | [Snowfall](https://mesoohonie.github.io/woodland/?scene=snow) |

## Run it offline

Download and extract the ZIP. Keep the folder together and open **index.html** in a modern browser. The viewer runs from disk without an account, location permission, API key or build step.

| Control | What it does |
| --- | --- |
| Left and right arrows | Step through the scenes. Use the menu to choose by name. |
| T | Start or end the eight-second scene rotation. |
| Space | Pause or resume motion when the page has focus. |
| H | Hide the controls. Tap the picture or press Escape to bring them back. |

The viewer honours reduced motion. The tour is optional. Select a scene to stop the tour.

Choose **Copy scene link** to share your current view. Only the scene name goes into the public URL. The **GitHub** link opens [Jordan Holmes’s profile](https://github.com/MeSooHonie).

## How it works

Woodland layers painted scenery, a foreground of branches and a Canvas 2D particle system. Wind speed and direction change the motion. The renderer draws at a lower frame rate on small screens and stops work when the tab is hidden.

Each scene uses saved conditions. The viewer makes no weather requests and includes no analytics. Share a scene by adding settings to the address, for example [midnight rain without controls](https://mesoohonie.github.io/woodland/?scene=night-rain&clean=1) or [a still winter lake](https://mesoohonie.github.io/woodland/?scene=winter&still=1).

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Viewer, controls and URL options |
| [woodland.js](woodland.js) | Scene selection, wind, particles and light calculations |
| [surface.css](surface.css) | Atmospheric colour, responsive framing and motion |
| [presets.json](presets.json) | Readable copy of the 15 settings bundled in the script |

## Check a change

Run `node --test tests/woodland.test.cjs tests/controls.test.cjs` from the project folder using Node.js 22 or later. No packages are required. For a visual check, start the tour, choose Snowfall, then hide and restore the controls.

[Report a problem or suggest a scene](https://github.com/MeSooHonie/woodland/issues). Include your browser and the scene name. Please remove personal information from screenshots.

Created by **Jordan Holmes** at [Holmes Web](https://holmesweb.ca) with AI-assisted development. The standalone viewer is free to download and run. Please contact Holmes Web before republishing the artwork or using the brand.
