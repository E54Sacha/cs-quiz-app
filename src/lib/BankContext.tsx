import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { loadLessons, type Bank } from "./bank";

type BankState = { bank: Bank | null; reload: () => void };

const BankContext = createContext<BankState>({ bank: null, reload: () => {} });

/** Loads the questions once for the whole app. */
export function BankProvider({ children }: { children: ReactNode }) {
  const [bank, setBank] = useState<Bank | null>(null);

  const reload = useCallback(() => {
    loadLessons().then(setBank);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return <BankContext.Provider value={{ bank, reload }}>{children}</BankContext.Provider>;
}

export const useBank = () => useContext(BankContext);
