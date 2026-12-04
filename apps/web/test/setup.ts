import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

const createMemoryStorage = (): Storage => {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear() {
      entries.clear();
    },
    getItem(key) {
      return entries.get(String(key)) ?? null;
    },
    key(index) {
      return [...entries.keys()][index] ?? null;
    },
    removeItem(key) {
      entries.delete(String(key));
    },
    setItem(key, value) {
      entries.set(String(key), String(value));
    },
  };
};

// Isolate browser storage from Node's experimental global in test workers.
Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: createMemoryStorage(),
});

// The full suite runs many jsdom workers in parallel; sample flows render
// several async panels and need longer than the 1s default to settle.
configure({ asyncUtilTimeout: 5000 });
