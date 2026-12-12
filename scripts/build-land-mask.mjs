// Builds public/journey/land-mask.png: an equirectangular (2048×1024) map,
// white land on black, from Natural Earth 1:110m land (public domain, via
// the world-atlas package). The globe samples it to place its land dots.
// Run once with `npm run land-mask`; the PNG is committed.
//
// Drawing happens in the Playwright Chromium the tests already use, so no
// native canvas package is needed.

import { readFile, writeFile } from "node:fs/promises";
import { feature } from "topojson-client";
import { chromium } from "@playwright/test";

const WIDTH = 2048;
const HEIGHT = 1024;
const OUT = new URL("../public/journey/land-mask.png", import.meta.url);

const topology = JSON.parse(await readFile(new URL("../node_modules/world-atlas/land-110m.json", import.meta.url), "utf8"));
const land = feature(topology, topology.objects.land);
const polygons = land.features.flatMap((item) =>
  item.geometry.type === "Polygon" ? [item.geometry.coordinates] : item.geometry.coordinates
);

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}
);
const page = await browser.newPage();
const dataUrl = await page.evaluate(
  ({ polygons, width, height }) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#fff";
    const x = (lng) => ((lng + 180) / 360) * width;
    const y = (lat) => ((90 - lat) / 180) * height;
    // Rings that cross the 180° meridian jump from +180 to -180; unwrap
    // them into one continuous outline and draw it again one world-width
    // to each side so both halves land on the map. A ring that circles
    // the pole (Antarctica) is drawn as it is.
    const unwrap = (ring) => {
      let shift = 0;
      const out = ring.map(([lng, lat], index) => {
        if (index) {
          const step = lng - ring[index - 1][0];
          if (step > 180) shift -= 360;
          else if (step < -180) shift += 360;
        }
        return [lng + shift, lat];
      });
      return shift === 0 ? out : null;
    };
    for (const rings of polygons) {
      const unwrapped = rings.map((ring) => unwrap(ring) || ring);
      for (const offset of [-360, 0, 360]) {
        ctx.beginPath();
        for (const ring of unwrapped) {
          ring.forEach(([lng, lat], index) =>
            index ? ctx.lineTo(x(lng + offset), y(lat)) : ctx.moveTo(x(lng + offset), y(lat))
          );
          ctx.closePath();
        }
        ctx.fill("evenodd");
      }
    }
    // Pure black and white keeps the PNG small.
    const image = ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < image.data.length; i += 4) {
      const value = image.data[i] > 127 ? 255 : 0;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png");
  },
  { polygons, width: WIDTH, height: HEIGHT }
);
await browser.close();

const png = Buffer.from(dataUrl.split(",")[1], "base64");
await writeFile(OUT, png);
console.log(`land mask: ${WIDTH}×${HEIGHT}, ${(png.length / 1024).toFixed(1)} KB`);
