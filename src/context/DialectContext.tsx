import React, { createContext, useCallback, useContext } from 'react';
import { Dialect } from '../types/zindoofit';
import { toBadiniText } from '../data/badiniTranslator';

interface DialectContextValue {
  dialect: Dialect;
  setDialect: (dialect: Dialect) => void;
  tr: (sorani: string, badini?: string) => string;
}

const DialectContext = createContext<DialectContextValue>({
  dialect: 'sorani',
  setDialect: () => undefined,
  tr: (sorani) => sorani,
});

interface DialectProviderProps {
  dialect: Dialect;
  setDialect: (dialect: Dialect) => void;
  children: React.ReactNode;
}

export const DialectProvider: React.FC<DialectProviderProps> = ({
  dialect,
  setDialect,
  children,
}) => {
  const tr = useCallback(
    (sorani: string, badini?: string): string => {
      if (dialect === 'sorani') return sorani;
      if (badini !== undefined) return badini;
      return toBadiniText(sorani);
    },
    [dialect]
  );

  return (
    <DialectContext.Provider value={{ dialect, setDialect, tr }}>
      {children}
    </DialectContext.Provider>
  );
};

export function useTr(): DialectContextValue {
  return useContext(DialectContext);
}
