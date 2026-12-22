# Making a new episode

An episode is one file in `scenes/`. It lists parts, joins them, names camera shots, and says what happens when. `scenes/switch.js` is a complete film in about 65 lines. Copy it to start.

## 1. Look at what exists

Open the workshop (`#workshop`). Every component is there with its settings. When one looks right, copy the line under "In a scene". [COMPONENTS.md](COMPONENTS.md) lists the connection points.

## 2. Write the scene

```js
export default {
  id: 'memory-trip',
  title: 'A number leaves memory',
  radius: 20,            // rough size of the subject, sets light, shadows and camera limits
  metresPerUnit: 0.01,   // 1 unit = 1 cm. Transistor: 1e-8. A diagram: null
  studio: { floor: -9 }, // height of the floor. Leave out for empty space

  items: {
    board: { type: 'motherboard' },
    cpu:   { type: 'cpu', mount: 'board:cpu', explode: { offset: [0, 0, 9] } },
    ram:   { type: 'ram', mount: 'board:dimm2', explode: { offset: [2, 0, 11], from: 0.3, to: 0.9 } },
  },

  circuits: {
    memory: {
      title: 'Memory bus', kind: 'data',
      traces: ['board:memory'],
      links: [{ from: 'board:dimm2.contacts', to: 'ram:contacts', lanes: 22, spreadFrom: 12, spreadTo: 12 }],
    },
  },

  labels: {
    cpu: 'cpu:label',
    ram: { at: 'ram:label', title: 'Memory', sub: 'The 2 starts here' },
  },

  opening: 'wide',
  shots: {
    wide:  { position: [40, 24, 60], target: [0, 4, 4], fov: 28, aperture: 0.8, drift: [-0.012, 0, 0] },
    close: { position: [20, 14, 26], target: [2, 7, 6], fov: 24, aperture: 1.5, drift: [0.014, 0, 0] },
  },

  film(tl) {
    tl.chapter(0, 'At rest');
    tl.caption(1, 5, 'The number 2 is waiting in memory.');

    tl.chapter(7, 'The trip').shot(6, 4, 'close').labels(9, ['ram', 'cpu']);
    tl.move('circuit:memory', { at: 8, dur: 1, to: 1 });
    tl.caption(8, 6, 'The processor asks, and the answer comes back along these wires.');
    tl.duration = 16;
  },
};
```

## 3. Add it to the page

In `app/main.js`, import the file and add it to `films`. In `index.html`, add a link such as `<a href="#memory">Memory</a>`. The player, chapters, parts list, connections, labels, information cards, scale bar and keyboard control all appear by themselves.

## 4. Check it

- Drag the slider back and forth. The same time must always give the same picture.
- Select every part and open it.
- Narrow the window to 400 pixels.
- Read each caption beside its accuracy label.

## Reference

### Items

| Key | Meaning |
| --- | --- |
| `type`, `params` | Component id and its settings |
| `mount` | `'item:anchor'`, places it on another part. The other part must be listed first |
| `at`, `rotate`, `scale` | Position, rotation in radians, size. Applied after `mount` |
| `group`, `title` | Items in one group are selected, hidden and labelled together |
| `explode` | `offset` for a straight path or `path` for a curved one, `rotate`, and `from` and `to` for its share of the movement |
| `pickable: false` | Clicks go through it |

A cable takes `from`, `to` and `via`. Each point in `via` is `{ rest: [x,y,z], apart: [x,y,z] }`, one position for the assembled scene and one for the exploded one.

### Film

Every time is in seconds, first the start, then the duration.

| Call | Does |
| --- | --- |
| `tl.chapter(at, title, { accuracy })` | Starts a chapter. `accuracy` is `documented`, `simplified` (default) or `illustrative` |
| `tl.caption(at, dur, text)` | Shows a sentence |
| `tl.shot(at, dur, 'name')` | Glides the camera to a shot |
| `tl.labels(at, ['cpu', 'ram'])` | Shows exactly these labels. `[]` clears them |
| `tl.move('explode', { at, dur, to })` | 0 assembled, 1 apart |
| `tl.move('circuit:memory', { at, dur, to })` | Brings a connection's light up or down |
| `tl.move('reveal:ram', …)`, `'open:cpu'`, `'dim:board'` | Fade a group, take one part apart, push something into the dark |
| `tl.param(at, dur, 'fin.gate', 1)` | Animates any setting of any item. Works best with settings marked live |

| `tl.at(at, { speed }, clip)` | Places a clip at that speed. Returns the time it ends |

Calls can be chained. `ease` can be `inOut` (default), `smooth`, `in`, `out` or `linear`.

### Slowly first, then faster

Write the event once as a clip, on its own clock that starts at 0. Place it as often as needed.

```js
const carry = (t) => t.param(0, 0.01, 'adder.settle', 0).param(0.1, 10, 'adder.settle', 1, 'linear');

tl.at(10, { speed: 1 }, carry);                // ten seconds, with narration
const end = tl.at(33, { speed: 4 }, carry);    // the same event in two and a half
```

Start a clip by setting its own starting state, as above, or the replay begins where the last one ended. Signals, fans and clocks follow the clip's speed. So does the note on screen: signals that are slowed a billion times read "4 billion" at quarter speed. `slowMotion` in the scene sets that number, or replaces the note with a sentence. `scenes/adder.js` is a working example.

### Long films

There is no limit on length or on the number of chapters. When the chapter names no longer fit, the bar shows the current one and marks the rest. Begin a new scene file when the scale or the set of parts changes, and join the files with `next`.

### Joining scenes

| Key | Does |
| --- | --- |
| `next: 'adder'` | When this film ends, dive into that one |
| `dives: { cpu: { to: 'switch', label: 'Down to one transistor' } }` | Adds a button to that part's information card |

This is how a film goes from centimetres to nanometres: each scale is its own scene with its own unit.

### Things on a beat

`clock: { hz: 0.5 }` in the scene gives it a shared digital clock. In `setup(stage)`, connect parts to it:

```js
setup(stage) {
  stage.get('r1').follow(stage.clock);
  stage.get('pipe').follow(stage.clock);
}
```

Registers, control units and pipelines have `follow()`. The clock belongs to the ambient side, so it is not affected by scrubbing. If a beat has to land on an exact moment of narration, animate the setting with `tl.param()` instead.

### When no component fits

Add one to `lib/components/`, not to the scene.

1. Make a class that extends `Component`, or `LogicComponent` for a diagram part with wires and lamps.
2. Fill in `id`, `category`, `params` and `info`, including the accuracy label and an honest `note`.
3. In `build(p)`, make shapes with `lib/geometry/`, take materials only from `this.mat('name')`, and register pieces with `part()` and connection points with `anchor()`.
4. Register it in `lib/index.js`. It appears in the workshop at once.

Do not declare class fields such as `count = 0`. `build()` runs before they would be set. Assign inside `build()`.
