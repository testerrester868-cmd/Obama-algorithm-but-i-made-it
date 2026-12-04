# Obama Pixelizer

A dependency-free, single-page website. You **must** upload an image (JPG, PNG, GIF, WEBP, BMP) — the site then samples that image's pixels and repaints them into an Obama profile silhouette.

## How it works

1. Drop or pick an image (required — the "Make Obama" button stays disabled until you do).
2. An Obama profile silhouette (hand-drawn bezier path) is rasterized to an offscreen mask canvas.
3. The output canvas is divided into a grid (adjustable pixel size, 6–28 px).
4. Each grid cell inside the mask samples the corresponding pixel of your uploaded image and paints it as a circle or square.
5. Cells outside the mask stay background, so your image's pixels literally form Obama.

Everything runs 100% client-side — no uploads, no servers, no dependencies.

## Run it

Open `index.html` in any modern browser, or serve the folder:

```
npx serve .   # or: python3 -m http.server
```

## Files

- `index.html` — page structure and controls
- `style.css` — dark theme styling
- `app.js` — mask generation, pixel sampling, and mosaic rendering
