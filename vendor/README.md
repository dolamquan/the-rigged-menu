# Three.js runtime

`three.min.js` is the classic-script build of **three 0.160.1**, obtained from the official npm package. A pinned classic build keeps the game usable directly from a local HTML file without a module server or CDN request.

`Reflector.js` is the same package's `examples/jsm/objects/Reflector.js`, adapted only by replacing its ES-module import/export wrapper with access to the local `THREE` global. The reflection shader and implementation remain upstream code.

Three.js and its example are MIT licensed. The required notice is retained in `THREE-LICENSE.txt`. The restaurant, character meshes, procedural materials, controls, and game integration are project code.
