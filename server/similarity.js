const commonWords = new Set('a an and are can do for how i in is it me my of on the to what with you your'.split(' '));

function titleWords(title) {
  const words = title.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  return new Set(words.filter(word => !commonWords.has(word)));
}

export function rankSimilarPosts(title, posts) {
  const draftWords = titleWords(title);
  if (!draftWords.size) return [];

  return posts.map(post => {
    const words = titleWords(post.title);
    const shared = [...draftWords].filter(word => words.has(word)).length;
    const score = shared / (draftWords.size + words.size - shared);
    return { ...post, score, shared };
  })
    .filter(post => post.score >= 0.35 && (post.shared >= 2 || post.score === 1))
    .sort((a, b) => b.score - a.score || b.createdAt - a.createdAt)
    .slice(0, 3)
    .map(({ shared, ...post }) => post);
}
