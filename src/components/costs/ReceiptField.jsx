import { useRef, useState } from "react";
import { Camera, Eye, ImagePlus, Trash2, Upload } from "lucide-react";
import { prepareReceipt } from "@/lib/receipts";

// Attaches a photo of the receipt to a cost. The picture is scaled down and kept
// in this browser, next to the cost it belongs to.
export default function ReceiptField({ value, onChange, onRemove, onView }) {
  const uploadRef = useRef(null);
  const cameraRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange(await prepareReceipt(file));
    } catch (problem) {
      setError(problem.message || "That image could not be read.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[color:var(--neo-ink-soft)]">Receipt image</p>
      <input ref={uploadRef} type="file" accept="image/*" onChange={pick} className="hidden" />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={pick} className="hidden" />

      {value ? (
        <div className="flex items-center gap-3 rounded-2xl neo-inset-sm p-2">
          <button type="button" onClick={onView} className="h-14 w-14 shrink-0 overflow-hidden rounded-xl" aria-label="View receipt">
            <img src={value.dataUrl} alt="Receipt" className="h-full w-full object-cover" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">{value.name || "Receipt"}</p>
            <p className="text-[11px] text-[color:var(--neo-ink-soft)]">
              {value.isNew ? "New photo, saved with this cost" : "Stored with this cost"}
            </p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              onClick={() => uploadRef.current && uploadRef.current.click()}
              className="neo-btn h-8 w-8"
              aria-label="Replace receipt"
            >
              <Upload className="h-4 w-4" />
            </button>
            <button type="button" onClick={onRemove} className="neo-btn h-8 w-8 text-[color:var(--neo-danger)]" aria-label="Remove receipt">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl neo-inset-sm p-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => cameraRef.current && cameraRef.current.click()}
            className="neo-btn px-3 py-2 text-xs font-semibold"
          >
            <Camera className="h-4 w-4" /> Take photo
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => uploadRef.current && uploadRef.current.click()}
            className="neo-btn px-3 py-2 text-xs font-semibold"
          >
            <ImagePlus className="h-4 w-4" /> Choose file
          </button>
          <span className="text-[11px] text-[color:var(--neo-ink-soft)]">
            {busy ? "Reading the photo…" : "JPG or PNG, kept in this browser with the cost."}
          </span>
        </div>
      )}

      {error ? <p className="mt-1.5 text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}
      {value && onView ? (
        <button type="button" onClick={onView} className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[color:var(--neo-accent)]">
          <Eye className="h-3.5 w-3.5" /> View the receipt
        </button>
      ) : null}
    </div>
  );
}