# Visual design system

The look: a dark studio, one object, real materials. Light means information. If something glows, a signal is there.

The values live in `lib/materials/palette.js` and `lib/materials/library.js`. Change them there and every episode changes together.

## Colour

| Name | Value | Used for |
| --- | --- | --- |
| Data | `#58d4ff` cyan | Values moving between parts |
| Control | `#3d7bff` blue | Addresses, commands, clocks: who, where and when |
| Power | `#ffa25c` copper | Energy being delivered |
| Tracked value | `#ffe27d` pale gold | Only the number the film follows: the 2, the 3 and the 5 |
| Void | `#050709` | Background |
| Text | `#eef3f6`, `#a9b8c1`, `#81919b` | Primary, secondary, quiet |

The three signals also differ in movement, so nobody has to rely on colour:

| Signal | Movement |
| --- | --- |
| Data | Irregular packets, because data is not regular |
| Control | Even ticks |
| Power | A slow, wide swell |

Two rules keep this readable over ten films. Signal colours never decorate, and pale gold is never used for anything but the tracked value.

## Materials

Components ask for a material by name: `aluminium`, `nickel`, `copper`, `gold`, `plastic`, `epoxy`, `ceramicDark`, `pcb`, `silicon`, `glass` and others. Metals reflect the studio's soft boxes. Silicon shifts colour with angle, as a real die does. Diagram parts such as gates and registers are dark ceramic tiles with etched names, so they belong to the same world as the hardware without pretending to be photographs.

## Light

- One warm key light from the upper right that casts shadows.
- One cool light from behind, to separate dark parts from a dark room.
- Large soft panels that exist only as reflections in metal.
- Highlights may bloom a little. Printed text must stay readable.

## Camera

| Rule | Value |
| --- | --- |
| Lens | 20 to 30 degree field of view. Long lenses make small things monumental |
| Movement | Always a slow drift, about 0.5 to 1.5 degrees a second. Never still, never handheld |
| Moves between shots | 3 to 8 seconds, in an arc around the subject |
| Depth of field | `aperture` 0.7 for wide shots, up to 1.6 for close ones. The subject is always sharp |
| Change of scale | `dive()`, through a flash of cyan |

## Type and labels

IBM Plex Sans for reading, IBM Plex Sans Condensed for labels and for text printed on the models. Labels stand in the margins with thin leader lines, like a printed plate. They never overlap and never sit on the subject. Show at most eight, and in a film only those the narration mentions.

Captions are one or two short sentences. Name the thing, then say what it does.

## Honesty

Every component and every chapter carries one of three labels, always visible in the frame:

| Label | Meaning |
| --- | --- |
| Documented | Outer shape and main dimensions follow a published standard or data sheet |
| Simplified | The structure is right. Counts, spacing or proportions are changed so it can be seen |
| Illustrative | A picture of something that has no visible form, or an invented layout |

Two readouts back this up. The scale bar shows the real width of what is on screen, or says "Diagram, not to scale". A second line says how far time has been slowed.

A real board carries a signal about 15 cm in a nanosecond. The films show it at about 15 cm a second, a billion times slower.

## Interface

The interface is dark panels, thin lines and one bright button per view. It stays out of the picture and builds itself from the scene. It works from 400 pixels wide. With "reduce motion" switched on, films open paused on a chosen frame.
