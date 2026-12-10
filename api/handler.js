import { app } from '../server/app.js';

export default function handler(req, res) {
  if (!process.env.MONGODB_URI) {
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Set MONGODB_URI in the hosting environment.' }));
    return;
  }
  const url = new URL(req.url, 'http://localhost');
  const route = url.searchParams.get('__campus_route');
  if (url.pathname === '/api/handler' && route !== null) {
    // Restore the public API path when the platform forwards the rewrite target.
    url.pathname = '/api/' + route.split('/').map(segment => encodeURIComponent(segment)).join('/');
    url.searchParams.delete('__campus_route');
    req.url = url.pathname + url.search;
  }
  return app(req, res);
}
