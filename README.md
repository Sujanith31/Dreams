# Caneform

A browser-local product configurator for six product categories, including bagasse and clear PET-style bottle variants. Units are millimetres. None of these models is a production drawing.

## Run and build

If you have the separate offline build, open Caneform.html in a current desktop browser. The source checkout runs locally with the commands below.

For source changes, install Node.js 22 and Python 3, then run the following commands from the project directory.

```sh
npm ci
npm test
npm run dev
```

Visit http://127.0.0.1:4317/ for development. Restart the development server after source edits. Use `npm run build` to generate the dist directory. Serve the contents of dist from a static web host with JavaScript MIME support. The multi-file build uses ES modules and needs HTTP or HTTPS.

## Custom dimensions

Open Bottle to choose Bagasse or Clear PET-style. The clear variant starts at 68 mm diameter and 246 mm overall height, with a 21 mm neck and a 0.6 mm wall. These are visual estimates from the reference photograph. The clear material is a design concept. Ask the supplier to document the resin and conditions for biodegradation before making any environmental claim.

Choose Size & shape to change the dimensions with small, standard or large presets, sliders or numeric inputs. Measurements and branding depth are in millimetres. The editor limits inward relief to 75% of the nominal thickness, rounded down to a tenth of a millimetre. The mark and local surfaces may affect the finished dimensions. This is a preview constraint, not a manufacturing specification.

Custom dimensions follow the model into saved designs and quote text. Capacity labels only appear for the original stock dimensions. Saved bottles from the first version retain their bagasse material.

## Lettering

Under Branding, enter the inscription and use the sliders or enter dimensions in millimetres. There is no character limit. Longer inscriptions may need a larger product or a taller font for legibility.

Choose **Full 360°** to run a single continuous inscription around a cup, bowl or either bottle. The other presets cover 90°, 180° and 270°. You can also set any intermediate length along the surface. Drag the model or use **Turn 90°** to check each side. On plates and lids, the angle presets put the inscription in a circle on the flat panel. Choose Straight to return to the centre. The spoon uses straight lettering along the handle.

Arc length is measured at the centre of the lettering band. A full wrap uses one complete circumference, including a small space between the first and last letters. Preset angles follow changes to the product diameter. The full-length slider position also selects a full wrap. The impression is part of the mesh all the way around.

- Text length controls the width of the complete name along the surface at the centre of the impression.
- Font size controls the visible height of the letters, including ascenders and descenders.
- Impression depth controls how far the letters project or recede.

Editing length or height preserves the other measurement. Auto-fit restores the proportions of the selected typeface. Each product and bottle material remembers its own settings. Resizing a product can temporarily limit the lettering to the available space. The specs and quote show the dimensions used in the preview. Very small letters and long names may lose detail at the preview resolution. Confirm legibility on a physical sample.

## Product data

- src/products.js holds sample measurements, supplier links, shade values and the default configuration.
- src/dimensions.js defines editable limits and derives the displayed dimensions for each model.
- src/profiles.js defines the cross sections of the vessels, including the tapered neck, internal cavity and closure.
- src/clear.js generates the clear wall and silver cap reflections for both renderers.
- src/geometry.js defines the sip aperture, plate and spoon sections. Update the profiles as well as the catalogue when replacing sample measurements. The 3D mesh is the source for point measurements.
- src/relief.js rasterizes the brand into a temporary height field. src/geometry.js displaces vertices and recomputes normals for each impression. The letters are part of the surface. Rendering does not require a decal.
- src/pulp.js generates the fibre texture and lighting. WebGL 2 is preferred. A software fallback draws the same geometry with simpler shading.
- src/viewer.js handles the camera, projected dimensions, pointer input and ray casting. Axes are relative to the centre of the model at the base plane. Y is vertical. Two points measure a straight segment through space, independent of zoom.
- src/main.js handles the controls, local bookmarks, specifications and downloadable quote requests.

## Before quoting production

The cup, spoon, lid, plate and bowl use supplier reference sizes. The fibre bottle uses a 500 ml product reference with estimated dimensions. Capacity labels are nominal and are not computed from enclosed volumes. The remaining geometry, wall profiles, closure design, shades, font sizes and relief depths are visual estimates. Check tolerances, lining, material performance and tooling with a manufacturer. The 90 mm lid and cup have not been fit-tested.

Designs stay in local browser storage. The quote form creates text for the buyer to send and does not transmit data or contact factories. No real brand, email address or factory account is configured.
