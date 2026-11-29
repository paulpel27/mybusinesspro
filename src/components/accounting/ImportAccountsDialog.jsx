import CsvImportDialog from "@/components/import/CsvImportDialog";
import { useData } from "@/lib/DataContext";
import { accountCsvTemplate, parseAccountCsv } from "@/lib/ledgerImport";

export default function ImportAccountsDialog({ open, onOpenChange }) {
  const { ledgerAccounts, save, reload, logActivity } = useData();

  const parse = (text) => parseAccountCsv(text, { accounts: ledgerAccounts });

  const runImport = async (accounts) => {
    for (const account of accounts) await save("ledgerAccounts", account);
    await logActivity(`${accounts.length} ledger account${accounts.length === 1 ? "" : "s"} imported from a CSV file`, "ledger");
    await reload();
  };

  return (
    <CsvImportDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import a chart of accounts from CSV"
      description="Codes must be 3 to 5 digits and the type must be assets, liabilities, equity, revenue or expenses. Accounts whose code already exists are skipped."
      templateName="mybusinesspro-chart-of-accounts-template.csv"
      templateCsv={accountCsvTemplate()}
      parse={parse}
      onImport={runImport}
      itemLabel="account"
    />
  );
}