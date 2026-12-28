# Caneform

A browser-local product configurator for six moulded fibre prototypes. Units are millimetres. None of these models is a production drawing.

## Run and build

If you have the separate offline build, open Caneform.html in a current desktop browser. The source checkout runs locally with the commands below.

For source changes, install Node.js 22 and Python 3, then run the following commands from the project directory.

```sh
npm ci
npm test
npm run dev
```

Visit http://127.0.0.1:4317/ for development. Restart the development server after source edits. Use `npm run build` to generate the dist directory. Serve the contents of dist from a static web host with JavaScript MIME support. The multi-file build uses ES modules and needs HTTP or HTTPS.

## Product data

- src/products.js holds sample measurements, supplier links, shade values and the default configuration.
- src/geometry.js defines lathe profiles, the sip aperture and spoon sections. Update the profiles as well as the catalogue when replacing sample measurements. The 3D mesh is the source for point measurements.
- src/relief.js rasterizes the brand into a temporary height field. src/geometry.js displaces vertices and recomputes normals for each impression. The letters are part of the surface. Rendering does not require a decal.
- src/pulp.js generates the fibre texture and lighting. WebGL 2 is preferred. A software fallback draws the same geometry with simpler shading.
- src/viewer.js handles the camera, projected dimensions, pointer input and ray casting. Axes are relative to the centre of the model at the base plane. Y is vertical. Two points measure a straight segment through space, independent of zoom.
- src/main.js handles the controls, local bookmarks, specifications and downloadable quote requests.

## Before quoting production

The cup, spoon, lid, plate and bowl use supplier reference sizes. The bottle uses a 500 ml product reference with estimated dimensions. Capacity labels are nominal and are not computed from enclosed volumes. The remaining geometry, wall profiles, closure design, shades, font sizes and relief depths are visual estimates. Check tolerances, lining, material performance and tooling with a manufacturer. The 90 mm lid and cup have not been fit-tested.

Designs stay in local browser storage. The quote form creates text for the buyer to send and does not transmit data or contact factories. No real brand, email address or factory account is configured.
