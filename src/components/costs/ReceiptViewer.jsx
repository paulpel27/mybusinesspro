import { Download } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { downloadReceipt } from "@/lib/receipts";

export default function ReceiptViewer({ receipt, open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel border-0 p-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">{receipt?.name || "Receipt"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Kept in this browser with its cost, and included in the encrypted backup.
          </DialogDescription>
        </DialogHeader>

        {receipt?.dataUrl ? (
          <img
            src={receipt.dataUrl}
            alt={`Receipt ${receipt.name || ""}`}
            className="mt-3 max-h-[70dvh] w-full rounded-2xl neo-inset-sm object-contain"
          />
        ) : null}

        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-4 py-2 text-xs font-semibold">
            Close
          </button>
          <button
            type="button"
            onClick={() => downloadReceipt(receipt)}
            className="neo-btn neo-btn-accent px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" /> Download
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}