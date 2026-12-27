'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import {
  BATCHES,
  LAB_BATCHES,
  TUT_BATCHES,
} from '@/lib/timetableResolver';

export { BATCHES, LAB_BATCHES, TUT_BATCHES };

type BatchContextType = {
  labBatch: string;
  setLabBatch: (b: string) => void;
  tutBatch: string;
  setTutBatch: (b: string) => void;
};

const BatchContext = createContext<BatchContextType>({
  labBatch: 'All',
  setLabBatch: () => {},
  tutBatch: 'All',
  setTutBatch: () => {},
});

const LAB_OPTIONS = ['All', ...LAB_BATCHES];
const TUT_OPTIONS = ['All', ...TUT_BATCHES];

export function BatchProvider({ children }: { children: React.ReactNode }) {
  const [labBatch, setLabState] = useState('All');
  const [tutBatch, setTutState] = useState('All');

  useEffect(() => {
    const savedLab = localStorage.getItem('classdesk_lab_batch');
    if (savedLab && LAB_OPTIONS.includes(savedLab)) {
      setLabState(savedLab);
    }
    const savedTut = localStorage.getItem('classdesk_tut_batch');
    if (savedTut && TUT_OPTIONS.includes(savedTut)) {
      setTutState(savedTut);
    }
  }, []);

  const setLabBatch = (b: string) => {
    setLabState(b);
    localStorage.setItem('classdesk_lab_batch', b);
  };

  const setTutBatch = (b: string) => {
    setTutState(b);
    localStorage.setItem('classdesk_tut_batch', b);
  };

  return (
    <BatchContext.Provider
      value={{ labBatch, setLabBatch, tutBatch, setTutBatch }}
    >
      {children}
    </BatchContext.Provider>
  );
}

export function useBatch() {
  return useContext(BatchContext);
}

export function BatchSelector() {
  const { labBatch, setLabBatch, tutBatch, setTutBatch } = useBatch();

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <span className="text-xs text-zinc-400 w-9 shrink-0">Lab:</span>
        {LAB_OPTIONS.map((b) => (
          <button
            key={b}
            onClick={() => setLabBatch(b)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition shrink-0 ${
              labBatch === b
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {b}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <span className="text-xs text-zinc-400 w-9 shrink-0">Tut:</span>
        {TUT_OPTIONS.map((b) => (
          <button
            key={b}
            onClick={() => setTutBatch(b)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition shrink-0 ${
              tutBatch === b
                ? 'bg-purple-600 text-white'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {b === 'All' ? 'All' : b.replace('12', '')}
          </button>
        ))}
      </div>
    </div>
  );
}
