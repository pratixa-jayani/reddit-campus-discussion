import { createContext, useContext, useEffect, useState } from 'react';

const PreferencesContext = createContext(null);
const storageKey = 'campus-discussions:saved';
const joinedKey = 'campus-discussions:joined';
const themeKey = 'campus-discussions:theme';

function readList(key, pattern) {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) return ids.filter(id => typeof id === 'string' && pattern.test(id)).slice(0, 100);
  } catch {
    // Preferences remain usable for the current visit.
  }
  return [];
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep preferences in memory when browser storage is disabled.
  }
}

function readTheme() {
  try {
    if (JSON.parse(localStorage.getItem(themeKey)) === 'light') return 'light';
  } catch {
    // Use the default theme.
  }
  return 'dark';
}

function toggleId(current, id) {
  return current.includes(id) ? current.filter(item => item !== id) : [id, ...current].slice(0, 100);
}

export function PreferencesProvider({ children }) {
  const [saved, setSaved] = useState(() => readList(storageKey, /^[0-9a-f]{24}$/));
  const [joined, setJoined] = useState(() => readList(joinedKey, /^[a-z0-9-]+$/));
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => savePreference(storageKey, saved), [saved]);
  useEffect(() => savePreference(joinedKey, joined), [joined]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    savePreference(themeKey, theme);
  }, [theme]);

  return <PreferencesContext.Provider value={{
    saved, joined, theme,
    toggleSaved: id => setSaved(current => toggleId(current, id)),
    toggleJoined: id => setJoined(current => toggleId(current, id)),
    toggleTheme: () => setTheme(current => current === 'dark' ? 'light' : 'dark'),
  }}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
