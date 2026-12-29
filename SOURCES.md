# Sources and permissions

- Flight Globe, the example, controls, plane silhouette, tests, build script and animation were made by Feivora eSIM with AI help and are distributed under the [MIT license](LICENSE). The GIF captures this renderer. There is no audio, third-party imagery, downloaded font, runtime library, tile service or tracking code.
- Made with [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/). The terms place the vector data in the public domain and explicitly allow modification, redistribution and commercial use. The underlying data remains public domain.
- [Land polygons, 1:110m, v5.1.2](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_land.geojson) are sampled into dots on latitude rings. Small islands and coastline details may disappear.
- [Populated places, 1:10m, v5.1.2](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_populated_places_simple.geojson) supplies place names and approximate city centres. The build selects major cities, capitals and additional destinations, normalizes some spellings and rounds coordinates. City names are not airport codes.

To reproduce the inline data, save both GeoJSON files with their original filenames in one folder, then run `node tools/data.mjs path/to/folder` from the project root. This is optional. No data downloads are needed to run the component.

The playground and its four copyable examples are original project code under the same [MIT license](LICENSE). The 360 × 360 preview GIF uses 80 frames from Flight Globe's own canvas for Los Angeles → Paris → Singapore. React, React DOM, Vue and Vite were used only to test the examples and are not bundled with the demo or component.
