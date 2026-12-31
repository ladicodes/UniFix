# Campus map

`render.mjs` draws the hero's model of UNILAG and Akoka from OpenStreetMap data (© OpenStreetMap contributors, ODbL; keep the credit on the page). It writes PNGs, which `encode.py` turns into `public/city/*`, and `src/components/home/city.json`. `model.js` is the 3D scene and its lighting; it needs a graphics card.

To redraw, save an Overpass result as `map.json`:

```
[out:json][timeout:150];
(way["highway"](B);way["building"](B);way["natural"~"water|coastline|wood|wetland"](B);way["leisure"](B);
relation["natural"="water"](B);way["amenity"="university"](B);relation["amenity"="university"](B););out geom;
```

with `B` as `6.488,3.366,6.552,3.416`, then run:

```
node scripts/campus-map/render.mjs map.json <path to puppeteer-core.js> <path to three/build> <path to chromium> <folder for the PNGs> src/components/home/city.json
```

`streets.mjs` reads the same `map.json` and writes the walkable streets and the named buildings the maps use:

```
node scripts/campus-map/streets.mjs map.json src/lib/streets.json src/lib/landmarks.json
```

Street layout and building outlines are real. Building heights, roofs, windows, trees and cars are invented, and the starting points in `places.json` are made up.
