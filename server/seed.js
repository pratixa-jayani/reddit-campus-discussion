import { ObjectId } from 'mongodb';
import { createConnection } from './db.js';

const { client, communities, posts } = createConnection();
const sampleCommunities = [
  { _id: 'campus-help', name: 'Campus Help', initials: 'CH', topic: 'campus', description: 'Find answers about campus services, accounts, Wi-Fi, and shared spaces.' },
  { _id: 'web-development', name: 'Web Development', initials: 'WD', topic: 'technology', description: 'Share what you are building and work through frontend and backend questions.' },
  { _id: 'student-life', name: 'Student Life', initials: 'SL', topic: 'campus', description: 'Compare notes on clubs, events, study routines, and life on campus.' },
];

const samples = [
  ['campus-help', 'Reset campus Wi-Fi password', 'My laptop stopped connecting after I changed my campus account password. How can I reconnect it?',
    'Forget the campus Wi-Fi network on your device, reconnect, and enter the updated campus account password. If that fails, check the official campus IT help page for network setup steps.'],
  ['campus-help', 'Connecting a new laptop to campus Wi-Fi', 'I replaced my laptop this week. What information should I have ready before setting up campus Wi-Fi?',
    'Have your campus account username and password ready. Use the setup instructions published by your campus IT team.'],
  ['campus-help', 'Where can I print after class?', 'I am looking for a printer near the library that is available in the evening.'],
  ['campus-help', 'Booking a group study room', 'Can a group of four reserve a study room for a project meeting on Friday?',
    'Check the library booking page for room capacity and available time slots.'],
  ['web-development', 'Show an error when a form submission fails', 'My React form calls an API. How can I keep the typed fields visible if the server returns an error?',
    'Keep the form values in state. In the catch block, set an error message and only reset the form after a successful response.'],
  ['web-development', 'React Router dynamic parameters', 'How do I get the ID from a URL such as /posts/123 inside my page component?'],
  ['web-development', 'Reset campus Wi-Fi password', 'I am using this example title to test a post form in a different community.'],
  ['student-life', 'Quiet places to revise between classes', 'Where do people go for 30 minutes of quiet revision between lectures?'],
  ['student-life', 'Starting a weekend study group', 'I am putting together a small study group for anyone interested in reviewing class concepts.'],
];

const entries = samples.map(([communityId, title, description, answer], index) => {
  const id = new ObjectId((index + 1).toString(16).padStart(24, '0'));
  const replyId = new ObjectId((index + 101).toString(16).padStart(24, '0'));
  const createdAt = new Date(Date.now() - (index + 1) * 3600_000);
  return {
    _id: id, communityId, title, description, createdAt, updatedAt: createdAt,
    replies: answer ? [{ _id: replyId, text: answer, createdAt }] : [],
    acceptedReplyId: answer ? replyId : null,
  };
});

try {
  await client.connect();
  for (const [collection, items] of [[communities, sampleCommunities], [posts, entries]]) {
    await collection.bulkWrite(items.map(item => ({
      updateOne: { filter: { _id: item._id }, update: { $setOnInsert: item }, upsert: true },
    })));
  }
  console.log('Demo data is ready: 3 communities and 9 sample posts.');
} catch (error) {
  console.error('Could not seed the database. Check the MongoDB connection and permissions.');
  process.exitCode = 1;
} finally {
  await client.close();
}
