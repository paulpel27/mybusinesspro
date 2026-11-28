import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import LockScreen from "@/components/access/LockScreen";
import { hasCustomCode } from "@/lib/accessCode";
import { encryptExistingRecords } from "@/lib/db";
import { lockStorage, unlockStorage } from "@/lib/workspaceCrypto";

const AccessContext = createContext({ code: null, updateCode: () => {}, lock: () => {} });

export function useAccess() {
  return useContext(AccessContext);
}

export default function AccessGate({ children }) {
  const [code, setCode] = useState(null);
  const [custom, setCustom] = useState(false);

  useEffect(() => {
    setCustom(hasCustomCode());
  }, []);

  // Entering the code opens the workspace and the encrypted database with it.
  const unlock = useCallback(async (value) => {
    await unlockStorage(value);
    await encryptExistingRecords();
    setCode(value);
  }, []);

  const lock = useCallback(() => {
    lockStorage();
    setCode(null);
  }, []);

  const value = useMemo(() => ({ code, updateCode: setCode, lock }), [code, lock]);

  return (
    <AccessContext.Provider value={value}>
      {code ? children : <LockScreen customCode={custom} onUnlock={unlock} />}
    </AccessContext.Provider>
  );
}