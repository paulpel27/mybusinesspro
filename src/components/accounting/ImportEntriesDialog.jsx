import CsvImportDialog from "@/components/import/CsvImportDialog";
import { useData } from "@/lib/DataContext";
import { entryCsvTemplate, parseEntryCsv } from "@/lib/ledgerImport";

export default function ImportEntriesDialog({ open, onOpenChange }) {
  const { ledgerEntries, ledgerAccounts, save, reload, logActivity } = useData();

  const parse = (text) => parseEntryCsv(text, { accounts: ledgerAccounts, entries: ledgerEntries });

  const runImport = async (entries) => {
    for (const entry of entries) await save("ledgerEntries", entry);
    await logActivity(`${entries.length} journal entr${entries.length === 1 ? "y" : "ies"} imported from a CSV file`, "ledger");
    await reload();
  };

  return (
    <CsvImportDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import journal entries from CSV"
      description="Enter net amounts per line and a VAT code: the VAT line is added automatically. Rows that share a reference become one entry, which must balance and use accounts from your chart."
      templateName="mybusinesspro-journal-entries-template.csv"
      templateCsv={entryCsvTemplate()}
      parse={parse}
      onImport={runImport}
      itemLabel="entry"
    />
  );
}