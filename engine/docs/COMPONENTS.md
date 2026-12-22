# Component catalogue

28 components. 16 are film-ready: they carry a close-up and are used in a film today, on their own or inside another part. 12 are starters: they have their final interface, work correctly and match the look, but need more detail before they carry a scene alone.

The first line of each entry gives the id, the accuracy label and the state. A setting marked "live" can be animated smoothly.

Every component also has `open`, `reveal`, `dim` and `highlight`, and can be cut away.

## Hardware

### Motherboard

`motherboard` · Documented · **Film-ready**. Episodes 6 and 9 need its voltage regulators, clock source and firmware chip as named parts

| | |
| --- | --- |
| Settings | `format` (ATX), `mask`, `covers`, `seed` (1 to 99) |
| Connection points | `cpu`, `cooler`, `cpu.memory`, `cpu.graphics`, `cpu.storage`, `cpu.chipset`, `cpu.power`, `dimm1`, `dimm1.contacts`, `dimm2`, `dimm2.contacts`, `dimm3`, `dimm3.contacts`, `dimm4`, `dimm4.contacts`, `pcie1`, `pcie2`, `pcie3`, `m2_1`, `m2_2`, `m2_1.contacts`, `m2_2.contacts`, `ports`, `eps`, `atx24`, `chipset`, `label` |
| Pieces that open | regulator heat sinks, port cover, chipset cover |
| Signals | `memory`, `graphics`, `storage`, `chipset`, `io`, `power` |

### Processor

`cpu` · Documented · **Film-ready**. Lid, thermal layer and die separate

| | |
| --- | --- |
| Settings | `width` (25 to 80), `length` (25 to 80), `dieWidth` (5 to 30), `dieLength` (5 to 34), `lid`, `floorplan` (cpu, gpu), `marking` (data) |
| Connection points | `top`, `label`, `die`, `memory`, `graphics`, `storage`, `chipset`, `power` |
| Pieces that open | die, thermal interface, lid |

### Graphics card

`gpu` · Simplified · **Film-ready**. Episode 7 needs repeating blocks on the die

| | |
| --- | --- |
| Settings | `length` (170 to 330), `fans` (1 to 3), `memory` (4 to 12), `finish` (satin, anodised, aluminiumDark), `speed` (0 to 3) live, `marking` (data) |
| Connection points | `die`, `contacts`, `label`, `power` |
| Pieces that open | heat sink, shroud and fans, back plate |

### Memory

`ram` · Documented · **Film-ready**. Episode 5 needs a view inside one chip

| | |
| --- | --- |
| Settings | `chips` (4 to 10), `spreader`, `finish` (satin, anodised, aluminiumDark), `label` (data) |
| Connection points | `contacts`, `label`, `top` |
| Pieces that open | spreader front, spreader back |

### Solid-state drive

`ssd` · Documented · **Film-ready**. Episode 8 needs the stacked chips inside a flash package

| | |
| --- | --- |
| Settings | `length` (42, 60, 80, 110), `flash` (1 to 4), `label`, `heatsink` |
| Connection points | `contacts`, `label` |
| Pieces that open | controller, flash, label |

### Processor cooler

`cooler` · Simplified · **Film-ready**

| | |
| --- | --- |
| Settings | `height` (90 to 170), `fins` (12 to 70), `pipes` (2 to 7), `pipeMetal` (copper, nickel), `fan`, `speed` (0 to 3) live |
| Connection points | `base`, `label` |
| Pieces that open | fin stack, heat pipes, fan |

### Fan

`fan` · Documented · **Film-ready**

| | |
| --- | --- |
| Settings | `size` (80, 92, 120, 140), `thickness` (12 to 38), `blades` (5 to 13), `speed` (0 to 3) live |
| Connection points | `label`, `mount` |
| Pieces that open | rotor |

### Heat sink

`heatsink` · Simplified · **Film-ready**

| | |
| --- | --- |
| Settings | `width` (10 to 160), `length` (10 to 160), `height` (4 to 60), `fins` (0 to 40), `finish` (anodised, aluminium, aluminiumDark, copper) |
| Connection points | `label`, `base` |
| Pieces that open | none |

### Power supply

`psu` · Documented · **Film-ready**

| | |
| --- | --- |
| Settings | `depth` (125 to 230), `watts` (300 to 1600), `speed` (0 to 3) live |
| Connection points | `atx24`, `eps`, `gpu`, `label` |
| Pieces that open | lid and fan, converter |

### Power cables

`cable` · Simplified · **Film-ready**. Follows two connection points wherever they move

| | |
| --- | --- |
| Settings | `cols` (1 to 12), `rows` (1 to 2), `gauge` (1 to 6), `lead` (5 to 120), `plugs`, `material` (sleeve, plastic, copper) |
| Connection points | `label` |
| Pieces that open | none |
| Signals | `flow` |

### Case and airflow

`chassis` · Illustrative · **Film-ready**

| | |
| --- | --- |
| Settings | `width` (300 to 520), `height` (340 to 560), `depth` (150 to 260), `fans` (0 to 3), `finish` (satin, anodised, steelPainted), `glass`, `speed` (0 to 3) live |
| Connection points | `glass`, `board`, `psu`, `label` |
| Pieces that open | glass side |

### Glass side

`glass-panel` · Illustrative · **Film-ready**. Hidden from the workshop

| | |
| --- | --- |
| Settings | `width` (60 to 520), `height` (60 to 560), `corner` (0 to 60) |
| Connection points | `label` |
| Pieces that open | none |

## Digital electronics

### Transistor

`transistor` · Simplified · **Film-ready for the basic switch**. Episode 2 needs the second type, a cross-section and an atom-level view. Episode 8 needs a charge trap

| | |
| --- | --- |
| Settings | `shape` (flat, fin, sheets), `fins` (1 to 4), `gate` (0 to 1) live, `glass` |
| Connection points | `source`, `drain`, `gate`, `channel`, `label` |
| Pieces that open | source and drain, gate, contacts |

### Logic gate

`logic-gate` · Illustrative · **Film-ready**. Episode 3 needs the transistors beneath the symbol

| | |
| --- | --- |
| Settings | `type` (AND, OR, XOR, NAND, NOR, XNOR, NOT), `a`  live, `b`  live, `leads` |
| Connection points | `a`, `b`, `out`, `label` |
| Pieces that open | none |

### Adder

`adder` · Simplified · **Film-ready**. `settle` shows the carry travelling. All 256 four-bit sums are checked

| | |
| --- | --- |
| Settings | `bits` (1 to 4), `a` (0 to 15) live, `b` (0 to 15) live, `settle` (0 to 1) live |
| Connection points | `sum`, `a`, `label` |
| Pieces that open | none |

### Multiplexer

`multiplexer` · Illustrative · **Starter**. Episode 5 needs an address decoder

| | |
| --- | --- |
| Settings | `inputs` (2, 4, 8), `select` (0 to 7) live |
| Connection points | `out`, `label` |
| Pieces that open | none |

### Register

`register` · Simplified · **Starter**. Episode 3 needs one bit opened into its loop of gates. Has `load()`, `latch()` and `follow(clock)`

| | |
| --- | --- |
| Settings | `bits` (1 to 16), `value` (0 to 65535) live, `name` (data) |
| Connection points | `in`, `out`, `label` |
| Pieces that open | none |

### Arithmetic and logic unit

`alu` · Illustrative · **Starter**. The output wires carry the real result

| | |
| --- | --- |
| Settings | `op` (ADD, SUB, AND, OR, XOR) live, `a` (0 to 255) live, `b` (0 to 255) live |
| Connection points | `a`, `b`, `out`, `control`, `label` |
| Pieces that open | none |

### Control unit

`control-unit` · Illustrative · **Starter**. Its pattern is invented. Episode 4 needs real instruction fields

| | |
| --- | --- |
| Settings | `wires` (4 to 16), `step` (0 to 31) live |
| Connection points | `instruction`, `out`, `label` |
| Pieces that open | none |

### Circuit traces

`trace` · Simplified · **Starter**. Episodes 2 and 3 need the stacked wiring inside a chip

| | |
| --- | --- |
| Settings | `lanes` (1 to 24), `length` (6 to 40), `bend` (-8 to 8), `kind` (data, control, power), `level` (0 to 1) live |
| Connection points | `from`, `to`, `label` |
| Pieces that open | none |

### Clock generator

`clock-generator` · Simplified · **Starter**. Episode 6 needs the wave tied to the shared clock

| | |
| --- | --- |
| Settings | `cycles` (2 to 10), `hz` (0.1 to 4) live |
| Connection points | `out`, `label` |
| Pieces that open | none |

## Architecture

### Processor core

`cpu-core` · Illustrative · **Starter**. `active` lights the path of one kind of instruction

| | |
| --- | --- |
| Settings | `active` (Everything, Fetch, Decode, Execute, Load, Store) live |
| Connection points | `memory`, `label` |
| Pieces that open | L1 instructions, Fetch, Decode, Control, Registers, ALU, Load and store, L1 data, L2 cache |

### Instruction pipeline

`pipeline` · Simplified · **Starter**. Episode 4 needs several instructions per step and a wrong guess

| | |
| --- | --- |
| Settings | `stages` (data), `program` (data), `hz` (0.1 to 3) live |
| Connection points | `in`, `out`, `label` |
| Pieces that open | none |

### Cache

`cache` · Simplified · **Starter**. `lookup()` and `fill()` follow the real lookup rule

| | |
| --- | --- |
| Settings | `sets` (2 to 16), `ways` (1 to 8), `address` (0 to 255) live, `name` (data) |
| Connection points | `address`, `data`, `label` |
| Pieces that open | none |

### Memory hierarchy

`memory-hierarchy` · Simplified · **Starter**. Episode 5 needs distance to stand for time

| | |
| --- | --- |
| Settings | `found` (Registers, L1 cache, L2 cache, L3 cache, RAM, SSD) live |
| Connection points | `Registers`, `L1 cache`, `L2 cache`, `L3 cache`, `RAM`, `SSD`, `label` |
| Pieces that open | Registers, L1 cache, L2 cache, L3 cache, RAM, SSD |

### Bus

`bus` · Simplified · **Starter**. Parallel wires or packets on lanes

| | |
| --- | --- |
| Settings | `kind` (data, address, control), `form` (parallel, packet), `lanes` (1 to 32), `length` (6 to 60), `value` (0 to 65535) live, `speed` (1 to 30) live |
| Connection points | `from`, `to`, `label` |
| Pieces that open | none |

### Input and output controller

`io-controller` · Illustrative · **Starter**. Device names are a setting

| | |
| --- | --- |
| Settings | `devices` (data), `active` (0 to 7) live |
| Connection points | `host`, `label` |
| Pieces that open | Drive, Network, USB, Sound |

### Tracked value

`tracked-value` · Illustrative · **Film-ready**. The same number as bits, voltage, charge or pixels

| | |
| --- | --- |
| Settings | `value` (0 to 9), `form` (bits, voltage, charge, pixels), `bits` (3 to 8) |
| Connection points | `label` |
| Pieces that open | none |

## Animation systems

| System in the brief | Where | How a scene uses it |
| --- | --- | --- |
| Exploded assembly and disassembly | `Stage.explode`, `Component.open` | `explode` on an item, `tl.move('explode', …)`, `'open:<group>'` |
| Component movement and transformation | `Stage`, `Timeline` | Paths and rotations in `explode`, `tl.param()` for settings |
| Signal propagation | `materials/signal.js` | `circuits`, with `traces` and `links` |
| Data-flow visualization | `Link`, `bus`, `tracked-value` | `links` between anchors, packets on a `bus` |
| Clock pulse and synchronization | `animation/Clock.js` | `clock: { hz }`, `follow(stage.clock)` |
| Camera transitions | `camera/CameraRig.js` | `shots`, `tl.shot()`, `next`, `dives` |
| Labels, annotations and callouts | `annotations/Callouts.js` | `labels`, `tl.labels()` |
| Timeline and sequencing | `animation/Timeline.js` | `film(tl)` |
| Cutaway and cross-section | `animation/Cutaway.js` | The slider on every information card. In code, `new Cutaway(part, axis).set(0.5)` |

## Sources for the dimensions

| Part | Figures | Source |
| --- | --- | --- |
| Motherboard, power supply | 305 × 244 mm, slots 20.32 mm apart, supply 150 × 86 × 140 mm | [ATX](https://www.wikiwand.com/en/articles/ATX) |
| Memory | 133.35 × 31.25 mm, 288 contacts, 1.1 V, two 32-bit channels | [DDR5 module data sheet](https://docs.rs-online.com/b951/A700000015828316.pdf) |
| Processor | 37.5 × 45 mm, 1,851 contacts | [LGA 1851](https://wikiwand.com/en/LGA_1851) |
| Graphics slot and lanes | 89 mm, 164 contacts, 63 GB/s each way for sixteen lanes of PCIe 5.0 | [PCI Express](https://en.wikipedia.org/wiki/PCIe) |
| Graphics power plug | up to 600 W | [12VHPWR connector](https://en.wikipedia.org/wiki/16-pin_12VHPWR_connector) |
| Drive | about 7 GB/s on PCIe 4.0 | [M.2 drive data sheet](https://storage-asset.msi.com/datasheet/storage/global/SPATIUM-M480-PCIe-4.0-NVMe-M.2-500GB.pdf) |
| Signal speed on a board | about 15 cm per nanosecond | [iConnect007](https://iconnect007.com//article/59290/propagation-speed-in-microstrip-slower-than-we-think/59293/design) |
| Gate spacing | 51 nm in one 5 nm-class process | [5 nm process](https://en.wikipedia.org/wiki/5_nm_process) |
| Cache and memory delays | 4, 17 and 51 cycles, 131 ns | [Chips and Cheese, Lion Cove](https://old.chipsandcheese.com/2024/09/27/lion-cove-intels-p-core-roars/) |

Several of these are encyclopedia pages. Check them against the standards themselves before any figure is spoken in a film.
