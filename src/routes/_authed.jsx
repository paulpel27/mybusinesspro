import { createFileRoute, Outlet } from "@tanstack/react-router";
import AppShell from "@/components/AppShell";
import { DataProvider } from "@/lib/DataContext";

// No sign-in: every record lives in this browser's IndexedDB, so the app opens
// straight into the workspace.
export const Route = createFileRoute("/_authed")({
  ssr: false,
  component: WorkspaceLayout,
});

function WorkspaceLayout() {
  return (
    <DataProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </DataProvider>
  );
}