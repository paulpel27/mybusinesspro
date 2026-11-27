import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import AppShell from "@/components/AppShell";
import { useIsMobile } from "@/hooks/use-mobile";
import { DataProvider } from "@/lib/DataContext";

// No sign-in: every record lives in this browser's IndexedDB, so the app opens
// straight into the workspace.
export const Route = createFileRoute("/_authed")({
  ssr: false,
  component: WorkspaceLayout,
});

function WorkspaceLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isMobile = useIsMobile();

  return (
    <DataProvider>
      <AppShell>
        {/* Slide push/pop between pages on phones only; instant on desktop. */}
        <AnimatePresence initial={false}>
          <motion.div
            key={pathname}
            initial={isMobile ? { opacity: 0, x: 24 } : false}
            animate={{ opacity: 1, x: 0 }}
            exit={isMobile ? { opacity: 0, x: -24 } : { opacity: 0 }}
            transition={isMobile ? { duration: 0.22, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </AppShell>
    </DataProvider>
  );
}