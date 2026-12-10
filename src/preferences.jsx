import { createContext, useContext, useEffect, useState } from 'react';

const SavedThreadsContext = createContext(null);
const storageKey = 'campus-discussions:saved';

function readSaved() {
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(ids)) return ids.filter(id => typeof id === 'string' && /^[0-9a-f]{24}$/.test(id)).slice(0, 100);
  } catch {
    // Saving still works for the current visit if storage is disabled.
  }
  return [];
}

export function SavedThreadsProvider({ children }) {
  const [saved, setSaved] = useState(readSaved);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {
      // Keep the current list in memory.
    }
  }, [saved]);

  function toggleSaved(id) {
    setSaved(current => current.includes(id)
      ? current.filter(item => item !== id)
      : [id, ...current].slice(0, 100));
  }

  return <SavedThreadsContext.Provider value={{ saved, toggleSaved }}>{children}</SavedThreadsContext.Provider>;
}

export function useSavedThreads() {
  return useContext(SavedThreadsContext);
}
