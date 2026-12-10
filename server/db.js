import { MongoClient } from 'mongodb';

export function createConnection() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  const db = client.db(process.env.MONGODB_DB || 'campus_discussions');
  return { client, communities: db.collection('communities'), posts: db.collection('posts') };
}
