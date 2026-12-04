const OUT_W = 800;
const OUT_H = 1040;

const fileInput = document.getElementById("file-input");
const dropZone = document.getElementById("drop-zone");
const fileNameEl = document.getElementById("file-name");
const cellSizeInput = document.getElementById("cell-size");
const cellSizeLabel = document.getElementById("cell-size-label");
const shapeSelect = document.getElementById("shape-size");
const generateBtn = document.getElementById("generate-btn");
const downloadBtn = document.getElementById("download-btn");
const statusEl = document.getElementById("status");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let sourceImage = null;

const SILHOUETTE = [
  "M 63,6",
  "C 52,2 42,6 39,14",
  "C 37,17 36.5,20 36,23",
  "C 34.5,27 35,30 36.5,31",
  "C 35,35 33,40 30.5,44.5",
  "C 30,46 31.5,47.5 33.5,47.5",
  "C 35,47.5 35.5,49 35,50.5",
  "C 33,52 32.5,54.5 34.5,55.5",
  "L 36,56.5",
  "C 33.5,58 34,61 36,61.5",
  "C 34.5,64 35,68 38,70.5",
  "C 41,73.5 46,75.5 51,76",
  "C 54,77.5 56,80 56.5,84",
  "L 56.5,102",
  "C 55,110 42,113 32,119",
  "L 28,130",
  "L 92,130",
  "L 92,119",
  "C 84,112 76,104 74,102",
  "L 74,72",
  "C 76,58 76,40 72,26",
  "C 70,17 68,9 63,6",
  "Z",
].join(" ");

const EAR = [
  "M 57,38",
  "C 62,36 64.5,41 62.5,47",
  "C 61.5,51 57,52 55.5,49",
  "C 54.5,45 54.5,40 57,38",
  "Z",
].join(" ");

const HAIR = [
  "M 63,6",
  "C 52,2 42,6 39,14",
  "C 38,17 37.5,20 37,23",
  "L 43,24",
  "C 45,18 51,15.5 57,16.5",
  "C 61,13.5 66,10 63,6",
  "Z",
].join(" ");

const EYE = { x: 43.5, y: 30.5, rx: 4.2, ry: 2.2 };

function drawMask(maskCtx, width, height) {
  const scaleX = width / 100;
  const scaleY = height / 130;

  maskCtx.save();
  maskCtx.scale(scaleX, scaleY);
  maskCtx.fillStyle = "#fff";
  maskCtx.fill(new Path2D(SILHOUETTE));
  maskCtx.fill(new Path2D(EAR));
  maskCtx.fill(new Path2D(HAIR));
  maskCtx.restore();

  maskCtx.globalCompositeOperation = "destination-out";
  maskCtx.beginPath();
  maskCtx.ellipse(
    EYE.x * scaleX, EYE.y * scaleY,
    EYE.rx * scaleX, EYE.ry * scaleY,
    -0.15, 0, Math.PI * 2
  );
  maskCtx.fill();
  maskCtx.globalCompositeOperation = "source-over";
}

let maskData = null;

function getMaskData() {
  if (maskData) return maskData;
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = OUT_W;
  maskCanvas.height = OUT_H;
  const maskCtx = maskCanvas.getContext("2d");
  drawMask(maskCtx, OUT_W, OUT_H);
  maskData = maskCtx.getImageData(0, 0, OUT_W, OUT_H);
  return maskData;
}

function drawPlaceholder() {
  ctx.fillStyle = "#0b0d10";
  ctx.fillRect(0, 0, OUT_W, OUT_H);
  ctx.strokeStyle = "#2a303a";
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, OUT_W - 20, OUT_H - 20);
  ctx.fillStyle = "#3a414d";
  ctx.font = "600 34px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Upload an image to begin", OUT_W / 2, OUT_H / 2 - 10);
  ctx.font = "400 22px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#5b6470";
  ctx.fillText("Your image's pixels will be rearranged into Obama", OUT_W / 2, OUT_H / 2 + 30);
}

function setStatus(msg, isError) {
  statusEl.textContent = msg;
  statusEl.classList.toggle("error", Boolean(isError));
}

function handleFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    setStatus("That's not an image file. Please choose a JPG, PNG, GIF, WEBP or BMP.", true);
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    sourceImage = img;
    fileNameEl.textContent = file.name;
    generateBtn.disabled = false;
    setStatus(`Loaded "${file.name}" (${img.naturalWidth}\u00d7${img.naturalHeight}). Now click "Make Obama".`);
    URL.revokeObjectURL(url);
    generate();
  };
  img.onerror = () => {
    setStatus("Could not read that image. Try a different file.", true);
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

function generate() {
  if (!sourceImage) {
    setStatus("You must upload an image first.", true);
    return;
  }

  const cell = parseInt(cellSizeInput.value, 10);
  const shape = shapeSelect.value;
  const mask = getMaskData();
  const m = mask.data;

  const sampleCanvas = document.createElement("canvas");
  const fit = Math.min(1, 640 / Math.max(sourceImage.naturalWidth, sourceImage.naturalHeight));
  sampleCanvas.width = Math.max(1, Math.round(sourceImage.naturalWidth * fit));
  sampleCanvas.height = Math.max(1, Math.round(sourceImage.naturalHeight * fit));
  const sctx = sampleCanvas.getContext("2d");
  sctx.drawImage(sourceImage, 0, 0, sampleCanvas.width, sampleCanvas.height);
  const src = sctx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data;

  ctx.fillStyle = "#0b0d10";
  ctx.fillRect(0, 0, OUT_W, OUT_H);

  let painted = 0;

  for (let y = 0; y + cell <= OUT_H; y += cell) {
    for (let x = 0; x + cell <= OUT_W; x += cell) {
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      const maskIdx = (Math.floor(cy) * OUT_W + Math.floor(cx)) * 4;
      if (m[maskIdx + 3] < 128) continue;

      const sx = Math.min(sampleCanvas.width - 1, Math.floor((cx / OUT_W) * sampleCanvas.width));
      const sy = Math.min(sampleCanvas.height - 1, Math.floor((cy / OUT_H) * sampleCanvas.height));
      const si = (sy * sampleCanvas.width + sx) * 4;

      let r = src[si];
      let g = src[si + 1];
      let b = src[si + 2];
      if (src[si + 3] < 16) {
        r = 30; g = 33; b = 38;
      }

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      if (shape === "circle") {
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.46, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, cell, cell);
      }
      painted++;
    }
  }

  downloadBtn.disabled = false;
  setStatus(`Done \u2014 ${painted.toLocaleString()} pixels of your image now form Obama.`);
}

dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") fileInput.click();
});
fileInput.addEventListener("change", () => handleFile(fileInput.files[0]));
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});

cellSizeInput.addEventListener("input", () => {
  cellSizeLabel.textContent = cellSizeInput.value;
  if (sourceImage) generate();
});
shapeSelect.addEventListener("change", () => {
  if (sourceImage) generate();
});

generateBtn.addEventListener("click", generate);

downloadBtn.addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "obama-pixelized.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

drawPlaceholder();
