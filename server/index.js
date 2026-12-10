import express from 'express';
import { ObjectId } from 'mongodb';
import { fileURLToPath } from 'node:url';
import { createConnection } from './db.js';
import { rankSimilarPosts } from './similarity.js';
import { topics } from '../shared/community-topics.js';

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function readText(value, name, min, max) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length < min || text.length > max) {
    throw new RequestError(400, name + ' must be ' + min + '–' + max + ' characters.');
  }
  return text;
}

function readPost({ title, description } = {}) {
  return {
    title: readText(title, 'Title', 5, 120),
    description: readText(description, 'Description', 10, 2000),
  };
}

function visitorId(req) {
  const id = req.get('x-campus-visitor');
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id || '') ? id : null;
}

function publicPost(post, req) {
  const { votes, ...fields } = post;
  return {
    ...fields,
    score: post.score ?? 0,
    viewerVote: votes?.[visitorId(req)] ?? 0,
  };
}

const { client, communities, posts } = createConnection();
const app = express();
const api = express.Router();
app.disable('x-powered-by');
app.use('/api', express.json({ limit: '16kb' }), api);

api.param('communityId', async (req, res, next, communityId) => {
  const community = await communities.findOne({ _id: communityId });
  if (!community) throw new RequestError(404, 'Community not found.');
  req.community = community;
  next();
});

api.param('postId', (req, res, next, postId) => {
  if (!ObjectId.isValid(postId)) throw new RequestError(400, 'Invalid post ID.');
  req.postId = new ObjectId(postId);
  next();
});

api.get('/health', async (req, res) => {
  await client.db().command({ ping: 1 });
  res.json({ status: 'ok' });
});

api.get('/communities', async (req, res) => {
  res.json(await communities.find().sort({ name: 1 }).toArray());
});

api.post('/communities', async (req, res) => {
  const { topic } = req.body ?? {};
  const name = readText(req.body?.name, 'Community name', 3, 48);
  const description = readText(req.body?.description, 'Description', 10, 180);
  if (!topics.some(option => option.id === topic)) throw new RequestError(400, 'Choose a valid community topic.');
  if (!/[\p{L}\p{N}]/u.test(name)) throw new RequestError(400, 'The name must contain a letter or number.');

  const slug = name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (slug === 'new') throw new RequestError(400, 'Choose a more specific community name.');
  const initials = name.match(/[\p{L}\p{N}]+/gu).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toLocaleUpperCase();
  const community = {
    _id: slug || 'community-' + new ObjectId().toHexString(), name, description, initials, topic,
  };
  try {
    await communities.insertOne(community);
  } catch (error) {
    if (error.code === 11000) throw new RequestError(409, 'A community with that name already exists.');
    throw error;
  }
  res.status(201).json(community);
});

function findFeed(req, query = {}) {
  const { status, sort, q, ids } = req.query;
  if (typeof q === 'string' && q.trim()) {
    const term = q.trim().slice(0, 120).replace(/[|\\{}()[\]^$+*?.-]/g, '\\$&');
    const search = new RegExp(term, 'i');
    query.$or = [{ title: search }, { description: search }];
  }
  if (status === 'answered') query.acceptedReplyId = { $ne: null };
  if (status === 'open') query.acceptedReplyId = null;
  if (typeof ids === 'string') {
    query._id = { $in: ids.split(',').slice(0, 100).filter(id => ObjectId.isValid(id)).map(id => new ObjectId(id)) };
  }

  const visitor = visitorId(req);
  const direction = sort === 'oldest' ? 1 : -1;
  const order = { createdAt: direction, _id: direction };
  const stages = [{ $match: query }];
  // Older posts have no score. Treat them as zero when sorting.
  if (sort === 'top') stages.push({ $set: { score: { $ifNull: ['$score', 0] } } });
  stages.push(
    { $sort: sort === 'top' ? { score: -1, ...order } : order },
    { $limit: 100 },
    { $set: {
      score: { $ifNull: ['$score', 0] },
      replyCount: { $size: { $ifNull: ['$replies', []] } },
      viewerVote: visitor ? { $ifNull: ['$votes.' + visitor, 0] } : 0,
    } },
    { $project: { replies: 0, votes: 0 } },
  );
  return posts.aggregate(stages).toArray();
}

api.get('/posts', async (req, res) => {
  res.json({ posts: await findFeed(req) });
});

api.get('/communities/:communityId/posts', async (req, res) => {
  const items = await findFeed(req, { communityId: req.community._id });
  res.json({ community: req.community, posts: items });
});

api.post('/communities/:communityId/similar-posts', async (req, res) => {
  const title = readText(req.body?.title, 'Title', 5, 120);
  const candidates = await posts.find(
    { communityId: req.community._id },
    { projection: { title: 1, createdAt: 1, acceptedReplyId: 1 } },
  ).sort({ createdAt: -1, _id: -1 }).limit(300).toArray();
  res.json({ matches: rankSimilarPosts(title, candidates) });
});

api.post('/communities/:communityId/posts', async (req, res) => {
  const data = readPost(req.body ?? {});
  const createdAt = new Date();
  const post = {
    ...data, communityId: req.community._id, createdAt, updatedAt: createdAt,
    replies: [], acceptedReplyId: null,
  };
  const { insertedId } = await posts.insertOne(post);
  res.status(201).json({ ...post, _id: insertedId });
});

api.get('/posts/:postId', async (req, res) => {
  const post = await posts.findOne({ _id: req.postId });
  if (!post) throw new RequestError(404, 'Post not found.');
  const community = await communities.findOne({ _id: post.communityId });
  res.json({ post: publicPost(post, req), community });
});

api.patch('/posts/:postId', async (req, res) => {
  const data = readPost(req.body ?? {});
  const post = await posts.findOneAndUpdate(
    { _id: req.postId },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!post) throw new RequestError(404, 'Post not found.');
  res.json(publicPost(post, req));
});

api.patch('/posts/:postId/vote', async (req, res) => {
  const visitor = visitorId(req);
  const value = req.body?.value;
  if (!visitor || ![-1, 0, 1].includes(value)) {
    throw new RequestError(400, 'A valid browser ID and a vote of -1, 0, or 1 are required.');
  }
  const field = 'votes.' + visitor;
  const previous = { $ifNull: ['$' + field, 0] };
  const pipeline = [{ $set: {
    [field]: value,
    score: { $add: [{ $ifNull: ['$score', 0] }, { $subtract: [value, previous] }] },
  } }];
  if (value === 0) pipeline.push({ $unset: field });
  // Update the score and ballot together even when different browsers vote concurrently.
  const post = await posts.findOneAndUpdate({ _id: req.postId }, pipeline, {
    returnDocument: 'after',
    projection: { score: 1 },
  });
  if (!post) throw new RequestError(404, 'Post not found.');
  res.json({ score: post.score, viewerVote: value });
});

api.delete('/posts/:postId', async (req, res) => {
  const result = await posts.deleteOne({ _id: req.postId });
  if (!result.deletedCount) throw new RequestError(404, 'Post not found.');
  res.status(204).end();
});

api.post('/posts/:postId/replies', async (req, res) => {
  const text = readText(req.body?.text, 'Reply', 2, 1000);
  const reply = { _id: new ObjectId(), text, createdAt: new Date() };
  const post = await posts.findOneAndUpdate(
    { _id: req.postId },
    { $push: { replies: reply }, $set: { updatedAt: reply.createdAt } },
    { returnDocument: 'after' },
  );
  if (!post) throw new RequestError(404, 'Post not found.');
  res.status(201).json(publicPost(post, req));
});

api.patch('/posts/:postId/accepted-answer', async (req, res) => {
  const { replyId } = req.body ?? {};
  if (replyId !== null && (typeof replyId !== 'string' || !ObjectId.isValid(replyId))) {
    throw new RequestError(400, 'Invalid reply ID.');
  }
  const query = { _id: req.postId };
  const acceptedReplyId = replyId === null ? null : new ObjectId(replyId);
  if (acceptedReplyId) query['replies._id'] = acceptedReplyId;
  const post = await posts.findOneAndUpdate(
    query,
    { $set: { acceptedReplyId, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!post) throw new RequestError(404, 'Post or reply not found.');
  res.json(publicPost(post, req));
});

api.use((req, res) => res.status(404).json({ error: 'API route not found.' }));

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const index = fileURLToPath(new URL('../dist/index.html', import.meta.url));
app.use(express.static(dist));
app.get('/{*page}', (req, res, next) => {
  if (!req.accepts('html')) return next();
  res.sendFile(index, error => {
    if (error?.code === 'ENOENT') return res.status(503).send('Run npm run build or open the Vite development URL.');
    if (error) next(error);
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof RequestError) return res.status(error.status).json({ error: error.message });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Send valid JSON.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'The request is too large.' });
  console.error('Request failed:', error.message);
  res.status(500).json({ error: 'The request could not be completed. Please try again.' });
});

try {
  await client.connect();
  await posts.createIndex({ communityId: 1, createdAt: -1, _id: -1 });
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
} catch (error) {
  console.error('Could not start. Check the MongoDB connection and database permissions.');
  await client.close();
  process.exitCode = 1;
}
