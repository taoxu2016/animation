/**
 * Public API. Scenes and pages import from here (or name components by id) and
 * never reach into the folders below, so those are free to change.
 */
import { define } from './core/registry.js';
import { Motherboard } from './components/hardware/Motherboard.js';
import { Cpu } from './components/hardware/Cpu.js';
import { Gpu } from './components/hardware/Gpu.js';
import { Ram } from './components/hardware/Ram.js';
import { Ssd } from './components/hardware/Ssd.js';
import { TowerCooler } from './components/hardware/TowerCooler.js';
import { Fan } from './components/hardware/Fan.js';
import { Heatsink } from './components/hardware/Heatsink.js';
import { Psu } from './components/hardware/Psu.js';
import { Cable } from './components/hardware/connectors.js';
import { Chassis } from './components/hardware/Chassis.js';
import { GlassPanel } from './components/hardware/GlassPanel.js';
import { Transistor } from './components/electronics/Transistor.js';
import { LogicGate, Adder, Multiplexer } from './components/electronics/gates.js';
import { Register, Alu, ControlUnit, Trace, ClockGenerator } from './components/electronics/blocks.js';
import { CpuCore, Pipeline, Cache, MemoryHierarchy, Bus, IoController, TrackedValue } from './components/architecture/blocks.js';

[
  Motherboard, Cpu, Gpu, Ram, Ssd, TowerCooler, Fan, Heatsink, Psu, Cable, Chassis, GlassPanel,
  Transistor, LogicGate, Adder, Multiplexer, Register, Alu, ControlUnit, Trace, ClockGenerator,
  CpuCore, Pipeline, Cache, MemoryHierarchy, Bus, IoController, TrackedValue,
].forEach(define);

export { Engine } from './core/Engine.js';
export { Stage } from './core/Stage.js';
export { Component } from './core/Component.js';
export { LogicComponent } from './components/electronics/Logic.js';
export { define, create, get, catalog } from './core/registry.js';
export { Timeline } from './animation/Timeline.js';
export { DigitalClock } from './animation/Clock.js';
export { Cutaway } from './animation/Cutaway.js';
export { Link } from './animation/Link.js';
export { CameraRig } from './camera/CameraRig.js';
export { Callouts } from './annotations/Callouts.js';
export { Player } from './ui/Player.js';
export { Workshop } from './ui/Workshop.js';
export * as palette from './materials/palette.js';
