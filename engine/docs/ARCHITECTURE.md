# Architecture

## The layers

Each layer may use the ones below it and never the ones above.

| Layer | Folder | Knows about |
| --- | --- | --- |
| Page | `app/` | Which film is showing |
| Scene | `scenes/` | Names of parts, connections, shots and times. Plain data and one `film()` function |
| Interface | `lib/ui/`, `lib/annotations/` | Whatever the scene declares. It builds itself from that |
| Direction | `lib/core/Stage.js`, `lib/animation/`, `lib/camera/` | Items, circuits, channels and shots, never what a part looks like |
| Components | `lib/components/` | Their own geometry, connection points and settings, never the scene they are in |
| Making | `lib/geometry/`, `lib/materials/` | Shapes and surfaces |
| Picture | `lib/render/`, `lib/core/Engine.js` | Light, renderer and clocks |

The eight concerns in the brief map onto this directly: geometry, materials and shaders, component definitions, animation controllers, camera, scene composition, interface, and scientific annotations. The last lives in each component's `info`, beside the thing it describes, so a fact cannot drift away from its part.

## Stable interfaces

These are the promises. Anything not listed can change without breaking a film.

### Component

```js
class Ram extends Component {
  static id = 'ram';
  static category = 'hardware';
  static params = { height: { type: 'number', default: 40, min: 31, max: 60, label: 'Height (mm)' } };
  static info = { title, short, summary, facts, accuracy, note };
  build(p) { /* part(), anchor(), signal(), child() */ }
}
```

| Member | Meaning |
| --- | --- |
| `params` | Settings with limits. The same declaration validates input and draws the workshop controls. `live: true` means it can change without rebuilding |
| `part(name, objects, { offset, rotate, from, to })` | A piece that can separate, and how it travels |
| `anchor(name, position, direction, { right })` | A named connection point. Scenes mount, wire and label only through these |
| `signal(name, geometry, { kind })` | A path that a circuit can light |
| `child(component)` | Use another component as a piece of this one. The adder is built from logic gates this way |
| `open`, `reveal`, `dim`, `highlight` | 0 to 1. Every component has all four without writing any code |
| `set(key, value)` | Change a setting |

### Scene

The full format is in [NEW-EPISODE.md](NEW-EPISODE.md). A scene refers to parts only by id (`'ram'`) and to points only by name (`'board:dimm2'`), so a part can be replaced by a better one without editing a film.

### Timeline

A film is a function of time. `evaluate(t)` works out every channel at time `t` and applies it, and nothing accumulates. That is why scrubbing, playing from any chapter and rendering frame 1,234 to a file all give the same picture. The automated check seeks around the first film and compares every part's position: the frames match exactly.

Channels every stage has: `camera`, `explode`, `labels`, `circuit:<id>`, and `reveal:`, `open:` and `dim:` for each group. `tl.param()` adds a channel for any component setting. `tl.at()` places a whole clip at any speed. A film has no maximum length.

Fans, light pulses and drifting electrons run on a second clock, the ambient clock, which eases to a stop on pause. With `new Engine({ manual: true })` and `step(1 / 60)`, both clocks advance only when told to, which is how a film would be exported as video.

## Decisions and their reasons

| Decision | Reason | Cost |
| --- | --- | --- |
| No build step | Every file can be read and changed as it is, and the page runs exactly the source | About 50 small files load instead of one |
| Three.js 0.187.0 shipped with the page | Nothing is fetched from another service, and a new release cannot change the look of a finished episode | Upgrades are deliberate: replace `vendor/three/`, compare the films |
| Own timeline, no GSAP | GSAP plays tweens. The films need any moment to be computable on its own, with cameras that blend along arcs. The timeline is about 100 lines | No ready-made plugins |
| WebGL 2, not WebGPU | The signal, fade and cutaway effects patch Three.js's WebGL shaders. WebGPU would need every one written a second time in another shading language | No compute shaders. The shader code sits in `lib/render/` and `lib/materials/`, so a move is contained |
| All shapes and textures are generated | No licences, no downloads, any size, any setting | Each part takes code, and organic shapes are harder |
| Logic parts compute | The adder's gates really evaluate. The animation cannot show a wrong sum | Slightly more code per part |
| One scene, one scale | Graphics hardware cannot hold centimetres and nanometres in one coordinate system. Each scene declares its own unit, and `dive()` joins them | A dive is a transition through light, not yet one unbroken camera move. See the roadmap |

## Effects shared by every material

`materials/fx.js` gives each component one set of controls that all its materials read: fade, dim, rim light and cutting plane. A new component gets these for free if it takes its materials from `this.mat('copper')`. A material made directly with Three.js would ignore them, so do not do that.

## Performance

The exploded computer draws about 0.9 million triangles in under 400 draw calls. The engine watches frame time and steps down in this order: resolution, contact shadows, depth of field. It never steps back up during a visit, to avoid visible switching. It was tested here with a software renderer, which proves the picture but not the speed, so frame rate on real graphics hardware is still to be measured.

## Known limits

- Cutting a part open does not cut its shadow.
- Inside a cut, solid parts look filled, but the cut face is flat shaded, not textured.
- Transparent parts are sorted per object, so two overlapping glass parts can blend in the wrong order from some angles.
- Traces on the motherboard follow plausible paths. They are not a real layout.
