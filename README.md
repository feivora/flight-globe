# Flight Globe

![A plane flies from Los Angeles to Paris, then the globe turns toward Singapore](./preview.gif)

**[Build a route and copy the code](https://feivora.github.io/flight-globe/)**

Turn city names into an animated 3D flight path. Load [one JavaScript file](./flight-globe.js) once, then add a globe in one line.

```html
<flight-globe cities="Los Angeles, Paris, Singapore" loop></flight-globe>
```

391 cities and the map fit in **14,163 bytes gzipped**. Canvas 2D, no WebGL, dependencies, API keys or tile requests.

[HTML](#html) · [React 18 and 19](#react-18-and-19) · [Vue 3](#vue-3) · [Embed without downloading](#embed-without-downloading) · [API](#es-module)

## HTML

Save [flight-globe.js](./flight-globe.js) next to your HTML file. Paste this where the globe goes.

```html
<script type="module" src="./flight-globe.js"></script>
<flight-globe cities="Los Angeles, Paris, Singapore"
  color="#ff703b" loop></flight-globe>
```

Serve the page over HTTP or HTTPS with a JavaScript MIME type for the module. Opening the file directly from disk can block it. For multiple globes, include the script just once.

## React 18 and 19

In a client-side React app, save [flight-globe.js](./flight-globe.js) next to `App.jsx`. Replace `App.jsx` with this component. Keep your existing entry point that renders `<App />`.

```jsx
import React from 'react'
import './flight-globe.js'

export default function App() {
  return <flight-globe
    cities={"Los Angeles, Paris, Singapore"}
    color={"#ff703b"} loop=""
  />
}
```

Tested with React and React DOM 18.3.1 and 19.3.1. The empty string sets the `loop` attribute in both versions. Remove the attribute to play once.

## Vue 3

In a Vue 3 app with `<div id="app"></div>` in its HTML, put [flight-globe.js](./flight-globe.js) next to `main.js`. Replace `main.js` with this entry point.

```js
import { createApp, h } from 'vue'
import './flight-globe.js'

createApp(() => h('flight-globe', {
  cities: "Los Angeles, Paris, Singapore",
  color: "#ff703b", loop: ""
})).mount('#app')
```

Tested with Vue 3.5.48. The render function uses the custom element directly, so no Vue compiler configuration is needed.

## Embed without downloading

Paste this single block into a page that allows module scripts and custom elements.

```html
<script type="module" src="https://feivora.github.io/flight-globe/flight-globe.js"></script>
<flight-globe cities="Los Angeles, Paris, Singapore"
  color="#ff703b" loop></flight-globe>
```

This loads the file from GitHub Pages on each uncached visit. Availability and updates depend on that hosted file. For production, [host your own copy](#html) to control the version and avoid a third-party request.

## Layout and local demo

The globe fills its parent. To limit it to an article column, use `flight-globe { width: min(100%, 32rem); margin: auto; }`. Allow space for a square canvas and a row of controls.

With Node.js 22, run `node serve.mjs` in the project folder and open [the playground](http://127.0.0.1:4783/). No install or build step is needed. Use **Browse cities** to add stops, choose a color and toggle **Loop**. Switch formats to copy the same route into another project.

**WordPress** · In a Custom HTML block, use the [HTML example](#html) with the actual site path, such as `/assets/flight-globe.js`. If your editor removes scripts, have the theme load the module once. The editor must also allow the custom tag. Check the rendered page.

## ES module

Use names, coordinates or a mix. Latitude and longitude are numbers in degrees, north and east positive.

```html
<div id="journey"></div>
<script type="module">
  import { mountFlightGlobe } from './flight-globe.js'

  const globe = mountFlightGlobe(document.querySelector('#journey'), [
    'Tokyo', { name: 'Cabin', lat: 49, lon: -125 }, 'Seattle'
  ], { duration: 3500, loop: true })
</script>
```

`cities()` returns all built-in names. `resolveRoute(input)` returns an array of `{ name, lat, lon }` or throws with the first problem. The element displays errors in place. Correcting the input restores the map.

- Use at least two stops. Separate names with commas, newlines, `->` or `→`. Return trips work. Consecutive stops must be distinct.
- Matching ignores case and accepts many unaccented spellings. San Jose means California and San José means Costa Rica. Valencia means Spain and Queenstown means New Zealand. For ambiguous names or unlisted destinations, supply coordinates.
- Positions are approximate city centres. The arcs illustrate a journey and do not represent scheduled flights or navigation data. Small islands can disappear at this scale.

### Options and controls

| Attribute | Default | Effect |
| --- | --- | --- |
| `cities` | required | Itinerary string. The JS property also accepts an array. |
| `duration` | `4800` | Milliseconds per leg, including the transition. Use 1000 or more. |
| `color` | `#ff703b` | CSS colour for the line and stops. |
| `loop` | off | Restart after the final stop. |
| `paused` | off | Wait for Play. |
| `static` | off | Show the completed leg with manual navigation only. |

Boolean attributes are enabled by presence. Omit them to turn them off. Pass equivalent keys in the options object to `mountFlightGlobe`. The return value is the element.

```js
globe.pause()
globe.cities = 'Madrid, Lisbon, Madrid'
globe.seek(0.25) // fraction of the full journey
globe.play()
console.log(globe.progress, globe.paused)
// Call globe.remove() when the host view is destroyed.
```

The previous and next buttons move between legs. Play becomes Replay at the end. Animation sleeps offscreen and in hidden tabs. Visitors who prefer reduced motion get the same controls as `static`. The canvas has an accessible route label. Include the itinerary as article text for readers without JavaScript.

## Tests and size

Run `node --test test/route.test.js` and `node tools/size.mjs`. No package installation is required. The self-contained JavaScript with repository line endings (LF) measures 28,945 bytes raw and **14,163 bytes gzipped** with Node 22.22.2 at level 9. A Windows checkout with CRLF line endings can give a larger result. The demo, docs and GIF are separate.

## License and optional credit

Flight Globe is made by Feivora eSIM. The code, the demo and these docs were written with AI help. We also run a [free travel globe](https://esim.feivora.com/en/globe/?ref=flight-globe) that lights up the places you have been.

[MIT](./LICENSE). Keep the license notice when redistributing the code. See [SOURCES.md](./SOURCES.md) for map data and reproduction steps.

The widget makes no requests, sets no cookies and inserts no links. If you want to credit the project, place this link next to your globe.

```html
<a href="https://esim.feivora.com/?ref=flight-globe">Made by Feivora eSIM</a>
```
