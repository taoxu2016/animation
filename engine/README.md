# How computers really work: the engine

A library of 3D computer parts, and the machinery to film them, for the Origins in Context series *How computers really work*. An episode is a short text file that names parts, wires them together and lists camera moves. It contains no geometry, no shaders and no interface code.

Plain JavaScript modules and Three.js 0.187.0, which is included. No build step, no package install, no image or model files.

| Read | For |
| --- | --- |
| [docs/NEW-EPISODE.md](docs/NEW-EPISODE.md) | Making an episode from parts that exist |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the code is divided, and what must stay stable |
| [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) | Colour, light, camera, type, labels and accuracy rules |
| [docs/COMPONENTS.md](docs/COMPONENTS.md) | Every part, its settings, its connection points and how finished it is |
| [docs/ROADMAP.md](docs/ROADMAP.md) | What to build next, in the order the films need it |

## Folders

```
index.html            the page
app/                  the prototype page: chooses which film to show
scenes/               one file per film
lib/index.js          the public list of everything a scene may use
lib/core/             Engine, Stage, Component, registry, settings
lib/components/       hardware/  electronics/  architecture/
lib/geometry/         shapes, fan blades, routed traces
lib/materials/        colours, materials, drawn textures, signal light, effects
lib/render/           studio lighting and the picture pipeline
lib/camera/           film and free camera
lib/animation/        timeline, links, clock, cutaway
lib/annotations/      labels with leader lines
lib/ui/               player and component workshop
tools/                automatic check of every control, and still pictures
vendor/three/         Three.js 0.187.0, unchanged, with its licence
docs/                 the documents above
```

## Run it

Serve the folder with any static file server and open `index.html`, for example `python3 -m http.server`. Opening the file directly does not work, because browsers do not load modules from `file://`.

## Check it after a change

```
npm install puppeteer-core          in any folder above this one
node tools/check.mjs                drives every control and every component, and lists what fails
node tools/stills.mjs computer 4 17.5 36 73
```

Both use Chrome with a software renderer, so they work on a machine without a graphics card. They say nothing about frame rate.

## Publish the page

The page is `index.html`, `app/`, `lib/`, `scenes/` and `vendor/`, kept under the same paths. Any static web host can serve it. `docs/`, `tools/` and this file are not part of the page.
