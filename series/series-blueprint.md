# How Computers Really Work: ten-episode series blueprint

Version of 22 December 2026.

## The series in brief

Ten films follow one tiny program from a key press down to single transistors and back. The program reads a 2 and a 3 from a file, adds them, and draws a 5 on the screen.

Episode 1 shows it happen in a blink and explains almost nothing. Each later episode opens one part of the machine and finds the same 2, 3 and 5 inside it, in a new form. Episode 10 repeats the opening shot, slowed down until every step can be seen.

| # | Title | Central question | What the program is doing here |
| --- | --- | --- | --- |
| 1 | The City Inside | Why does a computer need so many different parts? | A key is pressed and a 5 appears |
| 2 | The Switch | How can a solid crystal turn something on and off? | One transistor holds back, or lets through, one bit of the 2 |
| 3 | Rules Made of Switches | How can switches that know nothing do arithmetic? | 010 and 011 go into an adder, and 101 comes out |
| 4 | One Step at a Time | How does a machine follow instructions? | The add instruction passes through a CPU core |
| 5 | The Waiting Machine | Why does the fastest chip in the box spend so long waiting? | The 2 and the 3 travel from RAM to a register |
| 6 | Everyone on the Beat | How do billions of parts agree on when to act? | The same numbers cross the motherboard |
| 7 | Eight Million Dots | How is a whole screen redrawn 60 times a second? | The 5 becomes a small patch of lit pixels |
| 8 | Memory Without Power | How does a computer remember when it is switched off? | The program and its numbers wait as trapped charge |
| 9 | Waking Up | How does a computer start when nothing is running to start it? | The machine prepares a place for the program to run |
| 10 | Two Plus Three | What really happens when you run a program? | All of it, in one continuous journey |

Planned camera range per episode, approximate width of the frame:

| Episode | Widest | Closest |
| --- | --- | --- |
| 1 | 1 m | 1 cm |
| 2 | 1 cm | 0.5 nm |
| 3 | 10 µm | 10 nm |
| 4 | 1 cm | 1 µm |
| 5 | 10 cm | 50 nm |
| 6 | 30 cm | 1 cm |
| 7 | 50 cm | 10 µm |
| 8 | 10 cm | 10 nm |
| 9 | 1 m | 1 cm |
| 10 | 1 m | 0.5 nm |

No episode has a time limit. Each one runs for as long as it takes to explain its subject clearly, and the lengths may differ from film to film.

## Rules every episode shares

**Clarity sets the length.** The scene lists below are a minimum, and a scene can be split whenever an idea needs more room. Four habits keep every film easy to follow:

- One new idea per scene. If a scene needs two, it becomes two scenes.
- Show it, then name it, then let it run. The viewer sees something happen before hearing the technical word for it.
- Nothing is used before it has been explained, in this film or an earlier one.
- A scene is finished when someone with no background can say in their own words what happened.

**Beauty and precision together.** Every key animation gets time to be looked at, with the camera at rest at the moment that matters. Its shapes, order of events and numbers are checked against a source before it is called finished.

**One machine.** All ten films use the same unbranded desktop PC: a motherboard with a socketed CPU, two RAM modules, a graphics card, an M.2 SSD, a tower cooler and a power supply. Viewers learn its layout once, in episode 1, and are never lost again.

**One program.** The 2, the 3 and the 5 keep the same look wherever they appear, whether they are charge, voltage, bits in a register or pixels. That is how a viewer recognises them across ten films.

**Three accuracy labels.** A small badge is on screen whenever hardware is shown.

| Label | What it promises | Example |
| --- | --- | --- |
| Documented | Shape or layout follows a published specification, die photograph or teardown | The order of parts on the motherboard |
| Simplified | The structure is right, but the count, spacing or proportions are changed so it can be seen | An adder drawn with 3 bits, not 64 |
| Illustrative | A picture of something that has no visible form | A process, a page table, a glowing bit |

**Scale is always stated.** The series moves between a 30 cm board and features a few nanometres across. A readout shows the current width of the frame whenever the camera changes scale.

**Slow motion is always stated.** One clock cycle at 5 GHz lasts 0.2 nanoseconds. Any shot that shows a signal moving also shows how much time has been slowed.

**A glow means a signal, not a racing electron.** A voltage change crosses a circuit board at about 15 cm per nanosecond, roughly half the speed of light in air. The electrons themselves barely drift. The narration and the animation must never suggest otherwise.

**Each film ends at the next one’s door.** The last shot moves toward the part that the next episode opens.

## The ten episodes

Component names follow section 3 of the project brief. Names in *italics* are additions the brief does not list. *Tracked value* and the *scale, slow-motion and accuracy readouts* appear in every episode, so they are not repeated below.

### 1. The City Inside

**Why does a computer need so many different parts?** A finger presses a key and a 5 appears. The case opens, the machine drifts apart, and each part answers for itself. The film’s idea is that no single part can be fast, large and permanent at once, so a computer is a team of specialists with wires between them.

Key scenes:

1. A dark room, one key press, and a 5 on the screen. Nothing is explained.
2. The case dissolves and the whole computer separates into its parts. The view holds still long enough to take it in.
3. The camera visits each part in turn, with a close look at its materials and a plain account of its job.
4. The removal test. One part vanishes at a time and the film shows what stops working. Without RAM there is no room to work. Without the SSD nothing is remembered. Without cooling the CPU slows itself down, then shuts off.
5. Why not one perfect part? The CPU’s own small memory, the RAM and the SSD stand side by side. As each one holds more, it answers more slowly.
6. Power spreads outward from the supply, turns into heat, and is carried away by the cooler.
7. Data lights up between the parts, in a clearly different style from power.
8. The machine reassembles, and the camera falls through the CPU’s metal lid to bare silicon.

- **Concepts:** specialised parts, the trade between speed, size and permanence, power turning into heat, the motherboard as the meeting place.
- **Components:** Motherboard, CPU package and silicon die, GPU, RAM modules, SSD, Cooling systems and fans, Heat sinks, Power supply, Connectors and electrical contacts, Circuit traces, *PC case*, *Keyboard*, *Display*, *Scale dive*.
- **Visual idea:** the exploded view hangs in the dark like a city at night, and the lights come on district by district.
- **Connects to:** every later film, because each one enters through a part shown here. Its first shot returns in episode 10.
- **Get right:** the silicon die is far smaller than the metal lid people think of as the chip. In a current desktop PC the memory controller sits inside the CPU package, not in a separate chip on the board.

### 2. The Switch

**How can a solid crystal turn something on and off?** A transistor is a switch with no moving parts. The film begins with a crystal that barely conducts, adds a few foreign atoms, and then uses a nearby voltage to open and close a path through it. Everything else in the series is built from this one trick.

Key scenes:

1. The dive from the CPU lid to a single transistor, with the scale readout falling from centimetres to nanometres.
2. The silicon crystal. Each atom shares its outer electrons with four neighbours, so almost nothing is free to move.
3. One phosphorus atom arrives with an electron it holds only loosely. One boron atom arrives with an electron missing, and the gap moves through the crystal.
4. Two regions rich in free electrons sit apart, with a region between them that blocks the way. Nothing flows.
5. The gate voltage rises. Electrons gather under a thin insulator and a channel opens. The same moment is shown first in atoms, then in cross-section.
6. Off, on, off. The switch repeats at rising speed beside a trace of its voltage, until the pattern is obvious.
7. The two complementary types side by side. The voltage that opens one closes the other. Together they set one bit of the 2.
8. The shape changes over the decades: flat, then a raised fin, then stacked sheets with the gate wrapped all the way around. A leak through the closed switch shrinks as the gate wraps further.
9. The camera pulls back until one switch is lost among 92.2 billion on a single graphics chip.

- **Concepts:** semiconductors, doping, electric fields, the two transistor types, why wrapping the gate gives better control.
- **Components:** Transistors, CPU package and silicon die, Circuit traces, *Silicon lattice and charge carriers*, *Voltage waveform view*, *Scale dive*.
- **Visual idea:** the voltage inside the channel drawn as a hill that sinks when the gate turns on, labelled Illustrative.
- **Connects to:** episode 3, which wires switches together, episode 5, which stores charge beside one, and episode 8, which traps charge inside one.
- **Get right:** a name such as “2 nm” is a product generation, not a measurement. The industry roadmap puts the spacing between gates at that generation near 45 nm. A closed transistor also leaks a little, so “off” is never perfectly off.

### 3. Rules Made of Switches

**How can switches that know nothing do arithmetic?** Two switches in a row pass a signal only if both are on. That is already a rule. The film stacks rules until three small adders turn 010 and 011 into 101, which is 2 + 3 = 5.

Key scenes:

1. What a 1 and a 0 really are: two ranges of voltage on the same wire.
2. Two switches in series, tested with all four combinations.
3. Four transistors become one NAND gate, and the same four tests run through it.
4. The familiar gate symbol peels away from the real layout beneath it, so the viewer sees that one is a drawing of the other.
5. Counting in twos. Three columns are worth 4, 2 and 1, so 2 is 010, 3 is 011 and 5 is 101.
6. Gates assemble into a one-bit adder, which is tried with each kind of input.
7. The sum itself. The right column gives 1. In the middle column, 1 and 1 give 0 and push a carry to the left. The left column receives it, and the 5 appears.
8. The carry’s journey. In a long adder each column waits for its neighbour, and the delay grows with every column.
9. A faster way. Real chips work out many carries in parallel, shown beside the slow version.
10. Two gates are wired in a loop, and the loop remembers. Arithmetic now has somewhere to keep its answer.

- **Concepts:** true and false as voltages, truth tables, NAND as a gate from which every other can be made, binary addition, carry, feedback as memory.
- **Components:** Transistors, Logic gates, Adders, Registers, Circuit traces, *Voltage waveform view*.
- **Visual idea:** the carry is the hero of the film, a single pulse that crosses the adder and changes the answer.
- **Connects to:** episode 2 for the switches, and episode 4, where this adder sits inside the ALU.
- **Get right:** nothing on a chip looks like a gate symbol. Real designs also use many kinds of gate, so “everything can be built from NAND” must not become “everything is”.

### 4. One Step at a Time

**How does a machine follow instructions?** An instruction is only a number that opens certain paths and closes others. The film follows one add instruction through a core, slowly. Then it speeds up to reveal that a real core handles many instructions at once and guesses what comes next.

Key scenes:

1. Four lines of the program on screen: load, load, add, store. Each line turns into a pattern of bits.
2. A tour of the core at rest. The control unit, the registers and the ALU are each named before anything moves.
3. Fetch. A register holds the address of the next instruction, and the add instruction arrives.
4. Decode. The control unit reads the bits and the paths light up like railway points being set.
5. Execute. The 2 and the 3 leave their registers, pass through multiplexers and meet in the ALU. Inside is the adder from episode 3.
6. Write back. The 5 lands in a register on the next tick of the clock.
7. The same trip once more, faster and without narration, so the viewer can follow it alone.
8. Overlap. While one instruction adds, the next is being decoded and another is being fetched.
9. Width. The core opens out, and several instructions move side by side on every tick.
10. The program reaches a fork. The core guesses which way it will go and carries on.
11. One guess is wrong. The unwanted work is thrown away and the core starts again from the fork.

- **Concepts:** instructions as data, fetch, decode, execute and write back, pipelining, several instructions per cycle, branch prediction.
- **Components:** CPU cores, Control unit, ALU, Adders, Multiplexers, Registers, Instruction pipeline, Clock signal generators, CPU package and silicon die, *Instruction and program view*.
- **Visual idea:** the first pass is slow enough to follow every step. Later passes show the same trip at closer to real speed, with hundreds of instructions in flight.
- **Connects to:** episode 3 for the adder, episode 5 for where the numbers came from, and episode 6 for the clock.
- **Get right:** one instruction at a time is the teaching model, not the hardware. One recent laptop core decodes 8 instructions per cycle and tracks 576 in flight. The program must also read its numbers from a file. If 2 + 3 were written in the code, the compiler would work it out beforehand and the CPU would never add.

### 5. The Waiting Machine

**Why does the fastest chip in the box spend so long waiting?** The core asks for the 2, and the film stretches one clock cycle into one second. The nearest cache answers in 4 seconds. The next two levels take 17 and 51 seconds. RAM takes ten and a half minutes. A computer hides that wait by keeping copies close by.

Key scenes:

1. The film sets its rule: one clock cycle now lasts one second. The core asks for the 2, and a large clock starts on screen.
2. Two ways to keep a bit. One is a loop of six transistors, quick but large. The other is a single transistor and a tiny store of charge, small but slow.
3. The request misses in the first cache, then the second, then the third. Each is larger and farther away than the last.
4. The request reaches RAM. The address picks out one row among many thousands.
5. The whole row of tiny capacitors empties itself to be read, and is then refilled.
6. The answer comes back as a block of 64 bytes. The core asked for one number and received its neighbours as well.
7. The core asks for the 3. It was a neighbour, so it is already here, and the ten-minute wait shrinks to four seconds.
8. The opposite case. The same numbers are scattered far apart, and every request has to wait again.
9. RAM at rest is not at rest. Every cell is topped up again and again, because its charge leaks away.

- **Concepts:** memory hierarchy, caching, locality, SRAM and DRAM cells, refresh.
- **Components:** Memory hierarchy, Cache hierarchy, Registers, RAM modules, CPU cores, Data buses, Address buses, Multiplexers, Transistors, *Memory cells and arrays*, *Scale dive*.
- **Visual idea:** distance on screen stands for time. The RAM module recedes to the horizon until its real delay can be felt.
- **Connects to:** episode 4 for the core that waits, episode 6 for the road between, and episode 8, where the same scale puts the SSD at least 30 hours away.
- **Get right:** these delays were measured on one laptop chip and must be named as such. In the real program the operating system copies the numbers first, so they may already be in cache. The film shows a first read from RAM and labels it Simplified.

### 6. Everyone on the Beat

**How do billions of parts agree on when to act?** Nothing in a computer knows what “now” means except by listening for a tick. At 5 GHz, a signal on the motherboard covers only about 3 cm between ticks, so no single beat can rule the whole machine. Each part keeps its own time, and the film shows how they still meet.

Key scenes:

1. A circuit with no clock. Results arrive at slightly different moments, and a register catches a half-finished answer.
2. A sliver of quartz vibrates, and its steady beat is multiplied up to the speed of a core.
3. Two registers and the wire between them. The data arrives before the tick and is caught correctly.
4. The same shot again, with the data a moment late. The tick has passed, and the answer is wrong.
5. A race. One clock pulse sets out across the board, and ten more ticks pass before it reaches the far side.
6. An address goes out to RAM on one set of wires, and the data returns on another.
7. Two links compared. One delivers its first byte sooner, and the other delivers more bytes in total. “Fast” turns out to mean two things.
8. The graphics card link. An address and its data are packed together and sent as one parcel across many lanes.
9. One lane in close-up. It is a stream of bits with the timing hidden inside, and the receiver recovers the beat from the data.
10. The whole board at once, with every part pulsing in its own time.

- **Concepts:** clocks, setup time, frequency, latency against bandwidth, parallel and serial links, controllers.
- **Components:** Clock signal generators, Data buses, Address buses, Input/output controllers, Motherboard, CPU package and silicon die, RAM modules, GPU, SSD, Registers, Circuit traces, Connectors and electrical contacts, *Voltage waveform view*.
- **Visual idea:** rings of light spread from each clock like ripples, and data crosses only where the ripples line up.
- **Connects to:** episode 5 for the journey to RAM, episode 7 for what the graphics link carries, and episode 9 for the first tick after power-on.
- **Get right:** separate address and data wires still exist between the CPU and RAM. The graphics card and the SSD do not have them, because their links send addresses and data together in packets over the same lanes.

### 7. Eight Million Dots

**How is a whole screen redrawn 60 times a second?** A 4K screen has 8,294,400 pixels, which makes almost 500 million a second. A few brilliant workers would never keep up. The GPU answers with thousands of simple ones, all doing the same step on different data.

Key scenes:

1. An extreme close-up of the screen, where the 5 breaks up into red, green and blue points of light.
2. The size of the job. One worker colours pixels one after another, and the time for the frame runs out with most of the screen still dark.
3. The 5 as the GPU receives it: two triangles with a picture of a digit stretched across them.
4. Place. The corners of the triangles are moved to their position on the screen.
5. Cover. The GPU finds which pixels fall inside the triangles.
6. Colour. One pixel is worked out slowly, with its arithmetic on show.
7. A split screen. On one side a single core colours pixels one after another. On the other, thousands of units colour them together.
8. The camera rises over the GPU die, from one arithmetic unit to its group of 128 to the whole chip, until it looks like farmland from the air.
9. The finished frame waits in memory, and the display reads it out line by line.
10. The price of the work is heat. It spreads through the heat sink, and the fans spin up.

- **Concepts:** parallel work, vertices, triangles, rasterisation, shading, the frame buffer, refresh rate, heat as the price of work.
- **Components:** GPU, ALU, Memory hierarchy, Data buses, Heat sinks, Cooling systems and fans, *Triangle-to-pixel stages*, *Display*.
- **Visual idea:** one camera move from a glowing 5 on the glass, back through the cable, to the arithmetic unit that chose one of its pixels.
- **Connects to:** episode 4, as its opposite answer to the same problem, episode 6 for the link, and episode 3, because every colour is still arithmetic.
- **Get right:** the 21,760 “cores” on a high-end card are arithmetic lanes working in groups of 128. They cannot be compared with CPU cores. A display refreshes 60 times a second even when nothing is redrawn.

### 8. Memory Without Power

**How does a computer remember when it is switched off?** The power goes out and the whole machine goes dark, except for one small stick of flash memory. Inside it, the switch from episode 2 has gained a trap for electrons. Charge that is pushed in stays there without power, and that is how the program waits for you.

Key scenes:

1. The power is cut. RAM forgets, and the lights go out everywhere but the SSD.
2. The SSD opens to show its controller, its flash packages and the thin stacks of chips inside them.
3. The descent. The camera falls down a vertical channel through more than 300 layers of cells.
4. One cell in close-up. It is the switch from episode 2 with one extra layer, a trap between the gate and the channel.
5. Writing. A strong field pulls electrons through an insulator they should not be able to cross, and they stay in the trap.
6. Reading. An empty cell opens at a low test voltage, and a charged one needs a higher voltage. That difference is the stored bit.
7. More than one bit. Two levels of charge become four, then sixteen, and sixteen levels can stand for four bits.
8. The erase problem. Cells are written a page at a time but erased only in whole blocks, shown first with a block small enough to count.
9. The controller’s answer. New data is written somewhere else, and a map keeps track. The file seems to stay still while its charge moves house.
10. The power returns. The map leads to the program and its two numbers, still there.

- **Concepts:** trapped charge, threshold voltage, tunnelling, several bits per cell, pages and blocks, wear, the controller’s map.
- **Components:** SSD, Transistors, Input/output controllers, Memory hierarchy, Connectors and electrical contacts, *Memory cells and arrays*, *Silicon lattice and charge carriers*, *Scale dive*.
- **Visual idea:** a tower of cells seen from inside, lit only by the charge it holds.
- **Connects to:** episode 2 for the switch, episode 5 for the contrast with RAM, and episode 9, which needs something that survived the night.
- **Get right:** trapped charge does leak away over time, so an unpowered SSD is not a permanent archive. An erased cell normally reads as 1, not 0.

### 9. Waking Up

**How does a computer start when nothing is running to start it?** RAM is empty when the power comes on, and the program that fills it is itself a program. The answer is a ladder. A small piece of code that never left the machine starts a larger one, which starts a larger one still, until an operating system is ready to share the machine out.

Key scenes:

1. The button is pressed, and the supply’s voltages climb and settle.
2. The clock begins to tick, and the CPU is released.
3. The CPU wakes knowing only one thing, the address of its first instruction. That address leads to a small firmware chip on the motherboard.
4. RAM is not ready yet, so the first code uses the CPU’s own cache as its workspace.
5. The firmware sets up the RAM and moves into it. There is room to work at last.
6. The firmware finds the devices, chooses the SSD and starts the boot loader. The loader brings in the kernel.
7. The kernel divides the memory. Two programs use the same address and arrive at different places in RAM.
8. The kernel divides the time. A core switches between programs so quickly that all of them seem to run at once.
9. The kernel guards the hardware. A program that wants the screen or the SSD must ask, and the kernel does it on the program’s behalf.
10. The desktop appears. The machine is almost entirely idle, waiting for a key.

- **Concepts:** reset, firmware, boot loader, kernel, processes, virtual memory, interrupts, protection.
- **Components:** Motherboard, Power supply, Clock signal generators, CPU package and silicon die, CPU cores, Registers, RAM modules, SSD, Input/output controllers, Connectors and electrical contacts, Cooling systems and fans, *Firmware chip*, *Operating system view*, *Instruction and program view*, *Voltage waveform view*, *Display*.
- **Visual idea:** the dark city from episode 1 comes alive in the true order of startup, one district at a time.
- **Connects to:** episode 6 for the first tick, episode 8 for the stored system, and episode 10, which begins on this idle desktop.
- **Get right:** the operating system is not a place on the hardware, so every picture of it is labelled Illustrative. On many current PCs a separate security processor runs before the main CPU cores do.

### 10. Two Plus Three

**What really happens when you run a program?** The opening shot of the series returns, slowed down until it fills a whole film. The camera never cuts. It follows the 2 and the 3 from trapped charge to a glowing 5, through every place the viewer already knows.

The journey:

1. A key goes down. The keyboard reports it, and an input/output controller interrupts the CPU (episodes 6 and 9).
2. The operating system creates a process and maps the program file into its memory, mostly without loading it yet (episode 9).
3. The first instruction is missing from RAM. The SSD senses trapped charge and sends it across the board as data (episodes 8 and 6).
4. The program asks for its numbers, and the 2 and the 3 arrive in RAM as neighbours (episode 5).
5. They climb through the caches into two registers (episode 5).
6. The add instruction runs. A carry moves one place to the left, and 101 lands in a register (episodes 4, 3 and 2).
7. The number 5 becomes the character “5”, and the program asks for a window to be drawn (episodes 4 and 9).
8. The GPU turns the request into coloured pixels (episode 7).
9. The display reads the new frame, and light leaves the glass (episode 7).
10. The program ends. Its memory is handed back, and the file on the SSD is exactly as it was.

- **Concepts:** nothing new. The film’s subject is how the earlier nine fit together.
- **Components:** all of them, already built.
- **Visual idea:** in the last shot the machine hangs in its exploded view with the whole path lit at once. Then it closes, and the room is as dark and still as in episode 1.
- **Connects to:** every earlier film. Each stage returns to that film’s own signature shot and stays until the viewer has recognised it.
- **Get right:** hundreds of other tasks share the machine at the same moment, and the film should say it is following only one. A second run would skip much of the SSD step, because the file would still be in RAM.

## Components across the series

The series needs 38 components: the 25 hardware, electronics and architecture parts in the brief, and 13 it does not list. By the end of episode 6, 35 of them exist. Episodes 8 and 10 need nothing new.

Components per episode:

| Episode | New | Reused |
| --- | --- | --- |
| 1 | 16 | 0 |
| 2 | 3 | 5 |
| 3 | 3 | 5 |
| 4 | 7 | 5 |
| 5 | 5 | 8 |
| 6 | 1 | 14 |
| 7 | 1 | 9 |
| 8 | 0 | 10 |
| 9 | 2 | 16 |
| 10 | 0 | 38 |

### Components listed in the brief

Data-flow visualization appears twice in the brief. It is counted here as one of the nine animation systems, which all the episodes share.

| Component | First needed | Used again in |
| --- | --- | --- |
| Motherboard | 1 | 6, 9, 10 |
| CPU package and silicon die | 1 | 2, 4, 6, 9, 10 |
| GPU | 1 | 6, 7, 10 |
| RAM modules | 1 | 5, 6, 9, 10 |
| SSD | 1 | 6, 8, 9, 10 |
| Cooling systems and fans | 1 | 7, 9, 10 |
| Heat sinks | 1 | 7, 10 |
| Power supply | 1 | 9, 10 |
| Connectors and electrical contacts | 1 | 6, 8, 9, 10 |
| Circuit traces | 1 | 2, 3, 6, 10 |
| Transistors | 2 | 3, 5, 8, 10 |
| Logic gates | 3 | 10 |
| Adders | 3 | 4, 10 |
| Registers | 3 | 4, 5, 6, 9, 10 |
| CPU cores | 4 | 5, 9, 10 |
| Multiplexers | 4 | 5, 10 |
| ALU | 4 | 7, 10 |
| Control unit | 4 | 10 |
| Clock signal generators | 4 | 6, 9, 10 |
| Instruction pipeline | 4 | 10 |
| Memory hierarchy | 5 | 7, 8, 10 |
| Cache hierarchy | 5 | 10 |
| Data buses | 5 | 6, 7, 10 |
| Address buses | 5 | 6, 10 |
| Input/output controllers | 6 | 8, 9, 10 |

### Components the brief does not list

| Addition | Episodes | Why it is needed |
| --- | --- | --- |
| Tracked value | All | Keeps the 2, the 3 and the 5 recognisable as they change from charge to voltage to bits to pixels |
| Scale, slow-motion and accuracy readouts | All | Shows frame width, time stretch and the Documented, Simplified or Illustrative label |
| Scale dive | 1, 2, 5, 8, 10 | Moves the camera from centimetres to nanometres in one shot, swapping detail on the way |
| Display | 1, 7, 9, 10 | Shows the 5, down to its red, green and blue subpixels |
| Keyboard | 1, 10 | Starts and ends the story |
| PC case | 1, 10 | The object the audience recognises before it opens |
| Silicon lattice and charge carriers | 2, 8, 10 | Atoms, dopants, electrons and holes |
| Voltage waveform view | 2, 3, 6, 9, 10 | Shows a voltage over time next to the part that makes it |
| Instruction and program view | 4, 9, 10 | Lines of code that turn into bits |
| Memory cells and arrays | 5, 8, 10 | One family with three cell types: SRAM, DRAM and NAND flash |
| Triangle-to-pixel stages | 7, 10 | The graphics steps between a shape and a coloured pixel |
| Firmware chip | 9, 10 | Holds the first code the CPU runs |
| Operating system view | 9, 10 | Processes, memory maps and the kernel boundary, always labelled Illustrative |

### Listed components that need an inside

These are in the brief, but an episode needs more than their outer shape.

| Component | Detail to add | Episodes |
| --- | --- | --- |
| Transistors | Flat, fin and stacked-sheet shapes, plus a version with a charge trap | 2, 8 |
| Circuit traces | The stacked metal wiring inside a chip, as well as traces on a board | 2, 3 |
| Registers | One bit opened up into the loop of gates that stores it | 3, 6 |
| Instruction pipeline | Several instructions per cycle, and a wrong guess being thrown away | 4 |
| Multiplexers | An address decoder that picks one row of memory | 5 |
| Data buses | A packet link with several lanes, as well as parallel wires | 6, 7 |
| GPU | Repeating blocks of arithmetic units on the die | 7 |
| SSD | Controller, flash packages and the stacked chips inside them | 8 |
| Motherboard | Voltage regulators, the clock source and a socket for the firmware chip | 6, 9 |

## Suggested production order

Make the films in almost the order they will be shown, with one change: build episode 8 straight after episode 5. It reuses the memory cells while they are fresh. The release order stays 1 to 10.

| Stage | Films | Why at this point |
| --- | --- | --- |
| 1 | Episode 1, plus a separate test shot of the scale dive | The first prototype already covers most of episode 1. Five films depend on the dive, and it is the hardest shot to get right |
| 2 | Episodes 2 and 3 | Transistors come first because gates, adders and registers are assembled from them |
| 3 | Episodes 4 and 5 | These add 12 of the 38 components, the largest group after episode 1 |
| 4 | Episodes 8 and 6 | Mostly reuse. Input/output controllers are built here and serve both |
| 5 | Episodes 7 and 9 | Three new parts in total: the graphics stages, the firmware chip and the operating system view |
| 6 | Episode 10 | No new parts. The work is camera movement, timing and sound |

## Facts and sources

These figures were read from the linked pages while planning. Confirm each one against its source again before narration is recorded, and prefer a primary source where the link is to Wikipedia or a news site.

| Fact | Episode | Source |
| --- | --- | --- |
| 92.2 billion transistors on the full GB202 graphics chip. 21,760 shader cores on the RTX 5090, 128 to a group | 2, 7 | [NVIDIA architecture paper](https://images.nvidia.com/aem-dam/Solutions/geforce/blackwell/nvidia-rtx-blackwell-gpu-architecture.pdf) |
| “2 nm” describes no physical feature. The roadmap expects a gate spacing of 45 nm at that generation | 2 | [Wikipedia, 2 nm process](https://en.wikipedia.org/wiki/2_nm) |
| Stacked-sheet transistors follow the raised fin and control current better | 2 | [IEEE Spectrum](https://spectrum.ieee.org/tsmc-n2) |
| Any logic function can be made from NAND gates | 3 | [Wikipedia, NAND gate](https://en.wikipedia.org/wiki/NAND_gate) |
| Faster adders compute many carries in parallel | 3 | [Harvey Mudd College lecture](https://pages.hmc.edu/harris/class/e158/04/lect11.pdf) |
| Cache delays of 4, 17 and 51 cycles and a RAM delay of 131.4 ns at 4.8 GHz. 8 instructions decoded per cycle, 576 tracked | 4, 5 | [Chips and Cheese, Lion Cove](https://old.chipsandcheese.com/2024/09/27/lion-cove-intels-p-core-roars/) |
| Reading a DRAM row drains it, and its cells must be refreshed | 5 | [Wikipedia, Memory refresh](https://en.wikipedia.org/wiki/Memory_refresh) |
| DDR5 returns at least 64 bytes at a time and refreshes every 32 ms at normal temperatures | 5 | [Wikipedia, DDR5](https://en.wikipedia.org/wiki/DDR5) |
| Signals on a circuit board travel about 6 inches (15 cm) per nanosecond | 6 | [Signal and Power Integrity, InformIT](https://www.informit.com/articles/article.aspx?p=2916283&seqNum=5) |
| PCIe 5.0 carries 32 billion transfers per second per lane in each direction | 6 | [Keysight](https://www.keysight.com/blogs/en/tech/educ/pcie-5) |
| Flash with 321 layers is in mass production | 8 | [Guru3D](https://www.guru3d.com/story/sk-hynix-mass-produces-321layer-qlc-nand-for-nextgen-ssds/) |
| Flash is written by page and erased by block. A fast read takes 22.5 µs, writing about 200 to 700 µs, erasing about 3 to 5 ms | 5, 8 | [Flash-Cosmos paper](https://arxiv.org/pdf/2209.05566) |
| An x86 CPU starts at one fixed address, just below 4 GB | 9 | [Gentoo Wiki](https://wiki.gentoo.org/wiki/System_Initialization_of_Intel_x86_with_BIOS_Firmware) |
| Early firmware runs from the CPU cache until RAM is set up | 9 | [EDK II boot flow](https://github.com/lersek/edk2/wiki/PI-Boot-Flow) |
| The operating system maps a program into memory before it runs | 9, 10 | [University of Cambridge lecture](https://www.cl.cam.ac.uk/teaching/2122/AOS/advopsys-lecture-3-2-processes-in-practice.pdf) |

The stretched times in episode 5 come from these figures. At 4.8 GHz, 131.4 ns is about 631 cycles, or ten and a half minutes at one second per cycle. The 22.5 µs flash read is 108,000 cycles, or 30 hours.

### Still to source or measure

These statements are general knowledge used in planning and have no source yet.

- [ ] How long the real program takes from key press to visible 5, before any line says “in a blink”
- [ ] How long flash holds its charge without power, from an industry standard
- [ ] Which security processors start before the main CPU cores, and on which PCs
- [ ] How the receiver on a PCIe lane recovers the clock from the data
- [ ] Program files loading page by page as they are first touched
- [ ] Cache and RAM delays on a desktop PC like the one in the films, to replace the laptop figures
