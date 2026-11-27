import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";

const MAX_WIDTH = 600;
const MAX_HEIGHT = 300;

// Reads a logo file, scales it down and hands back a data URL plus its aspect
// ratio, both small enough to keep in the local settings record.
function readLogo(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("decode"));
      image.onload = () => {
        const scale = Math.min(1, MAX_WIDTH / image.width, MAX_HEIGHT / image.height);
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(image, 0, 0, width, height);
        resolve({ logoDataUrl: canvas.toDataURL("image/png"), logoAspect: width / height });
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function LogoField({ value, onChange }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    try {
      onChange(await readLogo(file));
    } catch {
      setError("That image could not be read. Try a PNG or JPG file.");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-16 w-28 place-items-center rounded-xl neo-inset-sm">
          {value ? (
            <img src={value} alt="Company logo" className="max-h-14 max-w-[104px] object-contain" />
          ) : (
            <ImagePlus className="h-5 w-5 text-[color:var(--neo-ink-soft)]" />
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => inputRef.current?.click()} className="neo-btn px-3 py-2 text-[11px] font-semibold">
            {value ? "Replace logo" : "Upload logo"}
          </button>
          {value ? (
            <button
              type="button"
              onClick={() => onChange({ logoDataUrl: "", logoAspect: 0 })}
              className="neo-btn px-3 py-2 text-[11px] font-semibold"
            >
              <X className="h-3.5 w-3.5" /> Remove
            </button>
          ) : null}
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={pick} />
      {error ? <p className="mt-2 text-[11px] font-medium text-[color:var(--neo-danger)]">{error}</p> : null}
      <p className="mt-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
        PNG or JPG, shown on invoice and credit note PDFs together with your company details.
      </p>
    </div>
  );
}