// Receipt images stay in this browser with the cost they belong to. Photos are
// scaled down first so a year of receipts does not bloat the local database.

const MAX_EDGE = 1400;
const MAX_BYTES = 900000;

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That image could not be opened."));
    image.src = src;
  });
}

export async function prepareReceipt(file) {
  if (!file) throw new Error("Pick a receipt image first.");
  if (!String(file.type || "").startsWith("image/")) throw new Error("Pick an image of the receipt (JPG, PNG or WEBP).");
  const original = await readAsDataUrl(file);
  const image = await loadImage(original);
  const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height));

  if (scale === 1 && original.length <= MAX_BYTES) {
    return { name: file.name, type: file.type, dataUrl: original, width: image.width, height: image.height };
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return {
    name: `${String(file.name || "receipt").replace(/\.[^.]+$/, "")}.jpg`,
    type: "image/jpeg",
    dataUrl: canvas.toDataURL("image/jpeg", 0.72),
    width: canvas.width,
    height: canvas.height,
  };
}

export async function downloadReceipt(receipt) {
  if (!receipt?.dataUrl) return;
  const blob = await (await fetch(receipt.dataUrl)).blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = receipt.name || "receipt.jpg";
  link.click();
  URL.revokeObjectURL(url);
}