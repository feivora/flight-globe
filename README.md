# Flight Globe

Turn a list of cities into a rotating 3D flight path. A single ES module includes the map, 391 city centres and playback controls. It renders a sphere with Canvas 2D and works without WebGL, dependencies, API keys or a network connection after loading.

![A plane flies from New York to London, then on to Dubai](./preview.gif)

**[Try the live demo](https://feivora.github.io/flight-globe/)** and copy the embed code for your own route.

## Try it locally

With Node.js 22, run `node serve.mjs` and open [the route editor](http://127.0.0.1:4783/). Pick a preset or type your own stops. **Browse cities** lists the built-in names. **Download JS** saves the entire runtime. **Copy embed** shows the HTML even when clipboard access is unavailable.

## Embed in HTML

Save [flight-globe.js](./flight-globe.js) beside your page, then paste these two lines where the map should appear.

```html
<script type="module" src="./flight-globe.js"></script>
<flight-globe cities="New York, London, Istanbul, Tokyo" loop></flight-globe>
```

Serve the page over HTTP or HTTPS with a JavaScript MIME type for the module. Opening an HTML file directly from disk can block module loading. On a static site, you can copy just `index.html`, `flight-globe.js`, `README.md`, `preview.gif`, `LICENSE` and `SOURCES.md` together for the demo.

The globe fills its parent. To limit it to an article column, use `flight-globe { width: min(100%, 32rem); margin: auto; }`. Allow space for a square canvas and a row of controls. Load the script once for any number of globes.

```html
<flight-globe cities="Lisbon, Paris, Rome" paused></flight-globe>
<flight-globe cities="Tokyo, San Francisco" color="#ff9640" loop></flight-globe>
<flight-globe cities="Hanoi, Seoul, Sydney" static></flight-globe>
```

**WordPress** · In a Custom HTML block, use the two-line example with the script's actual site path, such as `/assets/flight-globe.js`. If your editor removes scripts, have the theme load the module once. The editor must also allow the custom tag. Check the rendered page.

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

## React 19

Import the file once in your client entry point. A string prop works for both the initial render and subsequent route changes.

```jsx
import './flight-globe.js'

export default function Journey({ cities = 'Lisbon, Berlin, Madrid' }) {
  return <flight-globe cities={cities} loop="" />
}
```

## Tests and size

Run `node --test test/route.test.js` and `node tools/size.mjs`. No package installation is required. The self-contained JavaScript measures 28,945 bytes raw and **14,163 bytes gzipped** with Node 22.22.2 at level 9. The demo, docs and GIF are separate.

## License and optional credit

Flight Globe is made by Feivora eSIM. The code, the demo and these docs were written with AI help. We also run a [free travel globe](https://esim.feivora.com/en/globe/?ref=flight-globe) that lights up the places you have been.

[MIT](./LICENSE). Keep the license notice when redistributing the code. See [SOURCES.md](./SOURCES.md) for map data and reproduction steps.

The widget makes no requests, sets no cookies and inserts no links. If you want to credit the project, place this link next to your globe.

```html
<a href="https://esim.feivora.com">Made by Feivora eSIM</a>
```
