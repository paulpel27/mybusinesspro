import { createContext, useContext, useEffect, useMemo, useState } from "react";
import LockScreen from "@/components/access/LockScreen";
import { hasCustomCode } from "@/lib/accessCode";

const AccessContext = createContext({ code: null, updateCode: () => {} });

export function useAccess() {
  return useContext(AccessContext);
}

export default function AccessGate({ children }) {
  const [code, setCode] = useState(null);
  const [custom, setCustom] = useState(false);

  useEffect(() => {
    setCustom(hasCustomCode());
  }, []);

  const value = useMemo(() => ({ code, updateCode: setCode }), [code]);

  return (
    <AccessContext.Provider value={value}>
      {code ? children : <LockScreen customCode={custom} onUnlock={setCode} />}
    </AccessContext.Provider>
  );
}