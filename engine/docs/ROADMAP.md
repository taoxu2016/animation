# Roadmap

This follows the production order in the [series blueprint](../../series/series-blueprint.md). Each stage builds only what its films need, so nothing is made on speculation.

## Where things stand

| Area | State |
| --- | --- |
| Hardware from the brief | All ten exist. Nine are film-ready. The processor core is a starter |
| Digital electronics from the brief | All nine exist. Transistor, gate and adder are used in films. Six are starters |
| Architecture from the brief | All exist as starters |
| Animation systems from the brief | All nine work |
| The 13 parts the blueprint adds | Three exist: tracked value, the readouts, and the PC case. The scale dive exists as a transition. Nine are still to be made |

## Stage 1. Episode 1 and the scale dive

| Build | Why |
| --- | --- |
| Display and keyboard | The series opens and closes on them |
| A real scale dive | Today a dive passes through a flash of light. The film needs the lid to become silicon, the silicon to become blocks, and the blocks to become transistors in one move. The plan is four nested scenes, each drawn at its own scale, with the next one fading in while the last still fills the frame |
| Episode player | Episodes now have no time limit and many scenes. Scenes already lead into each other, but each has its own time bar. An episode needs one bar and one chapter list across all of them |
| Removal test | Episode 1 takes away one part at a time. `reveal` and `dim` already do this. It needs a "powered off" look for the rest of the machine |
| Frame rate on real hardware | Test on a laptop, a phone and a desktop. Decide the quality steps from measurements |

Ready when: one unbroken shot runs from the metal lid to one transistor and the scale bar reads correctly all the way.

## Stage 2. Episodes 2 and 3

| Build | Why |
| --- | --- |
| Silicon lattice and charge carriers | Atoms, dopants, electrons and holes |
| Second transistor type, and a cross-section with a labelled field | The pair that makes every gate |
| Voltage waveform view | Shows a voltage over time beside the part that makes it |
| Transistor-level NAND, joined to the `logic-gate` symbol | The symbol peels away from the real layout |
| One register bit as a loop of gates | Where memory begins |
| Stacked wiring inside a chip | Seen in both films |

Ready when: the adder in the "Sum" scene can be opened down to its transistors.

## Stage 3. Episodes 4 and 5

| Build | Why |
| --- | --- |
| Instruction and program view | Four lines of code that turn into bits |
| Control unit driven by real instruction fields | Its light pattern is invented today |
| Wider pipeline, with a wrong guess thrown away | How a real core works |
| Memory cells and arrays: SRAM, DRAM and flash | One family, three cell types. Episode 8 reuses it |
| Address decoder | Picks one row |
| `cpu-core` wired to the real `cache`, `register` and `alu` parts | Today it is one drawing |

Ready when: the program 2 + 3 runs through the core and every light on screen is computed, not animated.

## Stage 4. Episodes 8 and 6

| Build | Why |
| --- | --- |
| Inside of the drive: controller, packages, stacked chips, vertical channel | Episode 8 descends through it |
| Transistor with a charge trap | How flash remembers |
| Several clocks at once | Each part of the board keeps its own time |
| Clock wave tied to `DigitalClock` | Late data must visibly miss the tick |

## Stage 5. Episodes 7 and 9

| Build | Why |
| --- | --- |
| Triangle-to-pixel stages | From a shape to coloured dots |
| Repeating blocks on the graphics die | Seen from the air |
| Firmware chip | The first code to run |
| Operating system view | Always labelled Illustrative |

## Stage 6. Episode 10

No new parts. Join the existing scenes into one continuous path.

## Engine work alongside the films

| Work | When | Why |
| --- | --- | --- |
| Video export, one frame at a time | Before episode 1 is finished | The engine can already step frame by frame. It needs a page that saves the frames |
| Narration track | With the first recorded script | Chapters and captions should follow the audio's time |
| Automatic picture comparison | Before stage 2 | Render fixed moments of every film and compare after each library change, so improving a part cannot quietly damage a finished film |
| Cut faces with their own texture, and shadows that respect the cut | Stage 2 | Cross-sections carry episode 2 |
| WebGPU | Look again after stage 3 | Worth it only if a film needs far more moving particles than WebGL can draw |

## Rules for growing the library

1. Add a component when a second film needs it, or when the first film needs it in close-up.
2. Never rename an id, a setting or a connection point that a finished film uses. Add a new one.
3. Every new part arrives with an accuracy label, a note saying what was changed for clarity, and a source for each number.
4. A part is film-ready when it holds a close-up, opens, survives scrubbing and reads at phone size.
