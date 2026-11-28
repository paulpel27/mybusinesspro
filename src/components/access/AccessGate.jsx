import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import LockScreen from "@/components/access/LockScreen";
import { hasCustomCode, setAccessCode } from "@/lib/accessCode";
import { clearAll, encryptExistingRecords } from "@/lib/db";
import { hasStoredKey, lockStorage, unlockStorage } from "@/lib/workspaceCrypto";

const AccessContext = createContext({ code: null, updateCode: () => {}, lock: () => {} });

export function useAccess() {
  return useContext(AccessContext);
}

export default function AccessGate({ children }) {
  const [code, setCode] = useState(null);
  const [custom, setCustom] = useState(false);
  const [legacy, setLegacy] = useState(false);

  useEffect(() => {
    const stored = hasCustomCode();
    setCustom(stored);
    setLegacy(!stored && hasStoredKey());
  }, []);

  // Entering the code opens the workspace and the encrypted database with it.
  const unlock = useCallback(async (value) => {
    await unlockStorage(value);
    await encryptExistingRecords();
    setCode(value);
  }, []);

  // First start: the code the user picks here is the only way into the workspace,
  // and the data key is created (or replaced) together with it. Rows left by an
  // earlier install that had no code of its own cannot be opened, so they go.
  const create = useCallback(async (value) => {
    const stale = hasStoredKey();
    await setAccessCode(value);
    if (stale) await clearAll();
    await unlockStorage(value);
    await encryptExistingRecords();
    setLegacy(false);
    setCustom(true);
    setCode(value);
  }, []);

  const lock = useCallback(() => {
    lockStorage();
    setCode(null);
  }, []);

  const value = useMemo(() => ({ code, updateCode: setCode, lock }), [code, lock]);

  return (
    <AccessContext.Provider value={value}>
      {code ? children : <LockScreen setup={!custom} legacy={legacy} onUnlock={unlock} onCreate={create} />}
    </AccessContext.Provider>
  );
}