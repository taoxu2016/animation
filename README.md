# How Computers Really Work

Ten documentary films about what happens inside a computer, for Origins in Context. They follow one tiny program, 2 + 3, from a key press down to single transistors and back.

Every film is made from the same library of 3D computer parts, so a new episode is mostly a script and a list of camera moves.

| Folder | What is in it |
| --- | --- |
| [series/](series/series-blueprint.md) | The blueprint: all ten episodes, scene by scene, with sources |
| [engine/](engine/README.md) | The 3D library, the working prototype and its documentation |

## See the prototype

The page needs a small web server, because browsers do not load its modules from a double-clicked file. With Python installed:

```
cd engine
python3 -m http.server 8000
```

Then open http://localhost:8000. There are three linked films and a workshop that shows the parts with their settings.

## Make an episode

Start with [engine/docs/NEW-EPISODE.md](engine/docs/NEW-EPISODE.md).

## Included software

[Three.js](https://threejs.org) 0.187.0, in `engine/vendor/three/`, is used under the MIT licence. Its licence file is beside it.
