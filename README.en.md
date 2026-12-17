# Sidereal and Solar Days

Created by [MINZI4](https://github.com/MINZI4)

This is a self-contained offline Earth–Sun motion model. The same spin/orbit geometry compares a sidereal day with a mean solar day. It includes a 3D view, north-pole angle detail, surface-sky view, timeline, paired clocks, and keyboard-accessible controls. Use the language button to switch between Chinese and English; the first visit follows the browser language and the choice is remembered locally.

## Use

Open `index.html` directly in a browser. All scripts and data are in this folder; no build tool or network connection is required.

Drag the main view to rotate, right-click or hold Shift to pan, and scroll to zoom. With the canvas focused, use the arrow keys, `+`/`-`, and Space to rotate, zoom, and play. Drag the surface view to look around. The page respects `prefers-reduced-motion`.

Choose two times and mark them with A and B, then select Loop. The gold segment uses an expanded time scale. The sky view faces south by default, with negative hour angles east and positive west. The clocks count 24 hours per cycle from the starting noon.

## Scientific notes

The model uses a uniform circular orbit, an axis perpendicular to the orbital plane, and an equatorial observer. A mean solar day is 86,400 seconds and the orbital period is about 365.25636 mean solar days, giving a sidereal period of about 86,164.10 seconds. Sizes, distances, textures, the Milky Way, and lighting are illustrative; they do not represent a particular date or location. Angle readouts are calculated from the model geometry.

## Attributions and source terms

- Background sky: David Nash / Astronexus [HYG Database v4.1](https://github.com/astronexus/HYG-Database); the derived star table is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Milky Way map: NASA Scientific Visualization Studio / Ernie Wright, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/).
- Sphere textures: [Solar System Scope](https://www.solarsystemscope.com/textures/), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Scientific references: [U.S. Naval Observatory sidereal time](https://aa.usno.navy.mil/data/siderealtime) and [mean/apparent solar time](https://aa.usno.navy.mil/faq/eqtime).

The derived `stars.js` table includes stars down to magnitude 6.55 with quantized coordinates, magnitudes and colour indices. The Milky Way is dimmed. Earth combines day, night and cloud layers. The Sun has added limb shading and glow. The licences above apply to the respective assets.
