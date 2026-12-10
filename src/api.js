import axios from 'axios';
import { useEffect, useState } from 'react';

function getVisitorId() {
  const key = 'campus-discussions:visitor';
  try {
    const saved = localStorage.getItem(key);
    if (saved) return saved;
    const id = crypto.randomUUID();
    localStorage.setItem(key, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'X-Campus-Visitor': getVisitorId() },
});
export const communityPath = id => '/communities/' + encodeURIComponent(id);
export const postPath = id => '/posts/' + encodeURIComponent(id);

export function errorMessage(error) {
  return error.response?.data?.error || 'Could not complete the request. Please try again.';
}

export function useResource(path) {
  const [result, setResult] = useState({ path: null, data: null, error: '' });

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ path, data, error: '' });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ path, data: null, error: errorMessage(error) });
    });
    return () => controller.abort();
  }, [path]);

  function updateData(update) {
    setResult(current => ({ ...current, data: update(current.data) }));
  }

  return {
    data: result.path === path ? result.data : null,
    error: result.path === path ? result.error : '',
    loading: result.path !== path,
    updateData,
  };
}
