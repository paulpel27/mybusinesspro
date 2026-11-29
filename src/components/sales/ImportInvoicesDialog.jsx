import CsvImportDialog from "@/components/import/CsvImportDialog";
import { useData } from "@/lib/DataContext";
import { invoiceCsvTemplate, parseInvoiceCsv } from "@/lib/invoiceImport";
import { buildInvoiceEntries } from "@/lib/accounting";

export default function ImportInvoicesDialog({ open, onOpenChange, type = "sales" }) {
  const { ledgerInvoices, ledgerAccounts, save, reload, logActivity } = useData();
  const sales = type === "sales";
  const label = sales ? "sales invoice" : "purchase invoice";

  const parse = (text) => parseInvoiceCsv(text, { type, invoices: ledgerInvoices, accounts: ledgerAccounts });

  const runImport = async (invoices) => {
    for (const invoice of invoices) {
      const saved = await save("ledgerInvoices", invoice);
      for (const entry of buildInvoiceEntries(saved)) {
        await save("ledgerEntries", entry);
      }
    }
    await logActivity(`${invoices.length} ${label}${invoices.length === 1 ? "" : "s"} imported from a CSV file`, sales ? "sales" : "ledger");
    await reload();
  };

  return (
    <CsvImportDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Import ${label}s from CSV`}
      description={`One row is one invoice line; rows with the same invoice number become one invoice. ${
        sales ? "Sent invoices" : "Invoices"
      } are booked to the ledger with their VAT. Existing invoice numbers are skipped.`}
      templateName={`mybusinesspro-${type}-invoices-template.csv`}
      templateCsv={invoiceCsvTemplate()}
      parse={parse}
      onImport={runImport}
      itemLabel="invoice"
    />
  );
}