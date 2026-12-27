'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export const BATCHES = ['All', 'B1', 'B2', 'B3', 'B4'];

type BatchContextType = {
  batch: string;
  setBatch: (b: string) => void;
};

const BatchContext = createContext<BatchContextType>({
  batch: 'All',
  setBatch: () => {},
});

export function BatchProvider({ children }: { children: React.ReactNode }) {
  const [batch, setBatchState] = useState('All');

  useEffect(() => {
    const saved = localStorage.getItem('classhub_batch');
    if (saved && BATCHES.includes(saved)) {
      setBatchState(saved);
    }
  }, []);

  const setBatch = (b: string) => {
    setBatchState(b);
    localStorage.setItem('classhub_batch', b);
  };

  return (
    <BatchContext.Provider value={{ batch, setBatch }}>
      {children}
    </BatchContext.Provider>
  );
}

export function useBatch() {
  return useContext(BatchContext);
}

export function BatchSelector() {
  const { batch, setBatch } = useBatch();

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
      <span className="text-xs text-zinc-400 mr-1 shrink-0">Batch:</span>
      {BATCHES.map((b) => (
        <button
          key={b}
          onClick={() => setBatch(b)}
          className={`px-3 py-1 rounded-full text-xs font-medium transition shrink-0 ${
            batch === b
              ? 'bg-blue-600 text-white'
              : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
          }`}
        >
          {b}
        </button>
      ))}
    </div>
  );
}
