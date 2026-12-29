import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const js = readFileSync(new URL('../flight-globe.js', import.meta.url))
console.log('flight-globe.js (bytes)', {raw:js.length, gzip9:gzipSync(js,{level:9}).length})
