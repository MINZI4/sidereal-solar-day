# Sidereal and Solar Days

**[Open the interactive model](https://minzi4.github.io/sidereal-solar-day/)**

Created by [MINZI4](https://github.com/MINZI4)

This model compares a sidereal day with a solar day. It shows why Earth has to turn about one degree past a full rotation before the Sun crosses the local meridian again.

## Use

For offline use, choose **Code → Download ZIP** on GitHub, extract the whole archive, then double-click `index.html` in the extracted folder.

Drag to rotate the main view and scroll to zoom. Click the canvas, then press Space to play.

Right-drag or hold Shift and drag to pan. Use the arrow keys to rotate and `+` or `-` to zoom. Drag the surface view to look around. The page respects your reduced-motion setting.

Mark the start and end on the timeline with A and B, then select Loop. The gold segment stretches out the final part so you can see it more clearly. The sky view faces south by default; hour angles are negative to the east and positive to the west. Both clocks start at noon and count 24 hours per cycle.

## Scientific notes

The model uses a uniform circular orbit, an axis perpendicular to the orbital plane, and an equatorial observer. A mean solar day is 86,400 seconds and the orbital period is about 365.25636 mean solar days, giving a sidereal period of about 86,164.10 seconds. Sizes, distances, textures, the Milky Way, and lighting are illustrative; they do not represent a particular date or location. Angle readouts are calculated from the model geometry.

## Attributions and source terms

- Background sky: David Nash / Astronexus [HYG Database v4.1](https://github.com/astronexus/HYG-Database); the derived star table is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Milky Way map: NASA Scientific Visualization Studio / Ernie Wright, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/).
- Sphere textures: [Solar System Scope](https://www.solarsystemscope.com/textures/), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Scientific references: [U.S. Naval Observatory sidereal time](https://aa.usno.navy.mil/data/siderealtime) and [mean/apparent solar time](https://aa.usno.navy.mil/faq/eqtime).

The derived `stars.js` table includes stars down to magnitude 6.55 with quantized coordinates, magnitudes and colour indices. The Milky Way is dimmed. Earth combines day, night and cloud layers. The Sun has added limb shading and glow. The licences above apply to the respective assets.
