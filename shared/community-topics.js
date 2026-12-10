export const topics = [
  { id: 'campus', name: 'Campus life' },
  { id: 'technology', name: 'Technology' },
  { id: 'study', name: 'Study & academics' },
  { id: 'clubs', name: 'Clubs & events' },
  { id: 'career', name: 'Careers' },
  { id: 'arts', name: 'Arts & culture' },
  { id: 'sports', name: 'Sports & recreation' },
  { id: 'general', name: 'General discussion' },
];

const starterTopics = {
  'campus-help': 'campus',
  'student-life': 'campus',
  'web-development': 'technology',
};

export function communityTopic(community) {
  return topics.find(topic => topic.id === community.topic)
    ?? topics.find(topic => topic.id === starterTopics[community._id])
    ?? topics.find(topic => topic.id === 'general');
}
