// The invoice PDF layouts offered in the invoice view.
export const INVOICE_TEMPLATES = [
  {
    id: "classic",
    name: "Classic",
    description: "Company details on the left, document details on the right, hairline rules between the rows.",
  },
  {
    id: "banner",
    name: "Banner",
    description: "A full-width colour band with your logo and invoice number, and a highlighted total.",
  },
  {
    id: "compact",
    name: "Compact",
    description: "Small logo top right, tighter rows and a plain total, so long invoices still fit one page.",
  },
];

export const DEFAULT_TEMPLATE = "classic";

export function normalizeTemplate(id) {
  return INVOICE_TEMPLATES.some((template) => template.id === id) ? id : DEFAULT_TEMPLATE;
}