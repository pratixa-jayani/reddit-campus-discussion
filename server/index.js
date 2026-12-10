import { app, client, connectDatabase } from './app.js';

try {
  await connectDatabase();
  const port = Number(process.env.PORT || 3001);
  const host = process.env.BIND_HOST || '127.0.0.1';
  const server = app.listen(port, host, () => console.log('reddit-campus Discussion is listening on port ' + port));
  server.on('error', async error => {
    console.error('Could not start the web server:', error.message);
    await client.close();
    process.exitCode = 1;
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => client.close()));
  }
} catch {
  console.error('Could not start. Check the MongoDB connection and database permissions.');
  await client.close();
  process.exitCode = 1;
}
