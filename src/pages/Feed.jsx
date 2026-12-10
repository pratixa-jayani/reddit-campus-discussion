import { ArrowUpRight, Bookmark, ChevronDown, MessageCircle, Search, SlidersHorizontal } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { communityPath, postPath, useResource } from '../api.js';
import { Alert, CommunityAvatar, JoinButton, Loading, PostCard } from '../components.jsx';
import { usePreferences } from '../preferences.jsx';

const filters = [['', 'All posts'], ['open', 'Open'], ['answered', 'Answered']];

function FeedToolbar({ params, onChange }) {
  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    onChange(next);
  }

  const status = params.get('status') || '';
  const q = params.get('q') || '';
  return (
    <section className="feed-toolbar" aria-label="Filter discussions">
      <div className="feed-toolbar-line">
        <div className="filter-tabs" role="group" aria-label="Post status">
          {filters.map(([value, label]) => <button key={label} type="button" aria-pressed={status === value}
            onClick={() => update('status', value)}>{label}</button>)}
        </div>
        <label className="sort-select">
          <SlidersHorizontal size={15} aria-hidden="true" />
          <select aria-label="Sort discussions" value={params.get('sort') || ''} onChange={event => update('sort', event.target.value)}>
            <option value="">Newest</option>
            <option value="top">Top voted</option>
            <option value="oldest">Oldest</option>
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label>
      </div>
      {q && <div className="search-summary">Search results for <strong>{q}</strong>
        <button className="text-link" type="button" onClick={() => update('q', '')}>Clear search</button>
      </div>}
    </section>
  );
}

function FeedAside({ posts, community }) {
  const active = posts.filter(post => post.replyCount > 0).sort((a, b) => b.replyCount - a.replyCount).slice(0, 3);
  return (
    <aside className="feed-aside" aria-label="Discussion highlights">
      {community && <section className="aside-card">
        <div className="aside-heading"><CommunityAvatar community={community} /><h2>About this community</h2></div>
        <p className="muted">{community.description}</p>
      </section>}
      {active.length > 0 && <section className="aside-card">
        <h2>Most discussed</h2>
        <ul className="active-list">
          {active.map(post => <li key={post._id}>
            <Link to={postPath(post._id)}>
              <span>{post.title}</span><ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <span className="active-replies">{post.replyCount} {post.replyCount === 1 ? 'reply' : 'replies'}</span>
          </li>)}
        </ul>
      </section>}
    </aside>
  );
}

function PostList({ posts, communities }) {
  const byId = new Map(communities.map(community => [community._id, community]));
  return <div className="post-list" aria-label="Discussions">
    {posts.map(post => <PostCard key={post._id} post={post} community={byId.get(post.communityId)} />)}
  </div>;
}

export function FeedPage({ communities }) {
  const { communityId } = useParams();
  const [params, setParams] = useSearchParams();
  const base = communityId ? communityPath(communityId) + '/posts' : '/posts';
  const query = params.toString();
  const { data, error, loading } = useResource(base + (query ? '?' + query : ''));
  const community = data?.community || communities.find(item => item._id === communityId);

  return (
    <div className="feed-layout">
      <section className="feed-main" aria-label="Discussion feed">
        <header className="feed-heading">
          <div className="feed-heading-text">
            {community && <CommunityAvatar community={community} />}
            <h1>{community?.name || (communityId ? 'Discussions' : 'Your campus feed')}</h1>
            <p>{community?.description || (!communityId ? 'Questions, answers, and updates from across campus.' : null)}</p>
          </div>
          {community && <JoinButton community={community} />}
          {!communityId && <MessageCircle className="feed-heading-mark" aria-hidden="true" strokeWidth={0.85} />}
        </header>
        {communityId && <form className="community-search" role="search" aria-label="Search this community"
          onSubmit={event => {
            event.preventDefault();
            const q = new FormData(event.currentTarget).get('q').trim();
            const next = new URLSearchParams(params);
            if (q) next.set('q', q);
            else next.delete('q');
            setParams(next);
          }}>
          <button className="search-icon" type="submit" aria-label="Submit community search"><Search size={18} aria-hidden="true" /></button>
          <input key={params.get('q') || ''} name="q" type="search" aria-label="Search this community"
            defaultValue={params.get('q') || ''} maxLength={120} placeholder="Search this community" />
        </form>}
        <FeedToolbar params={params} onChange={setParams} />
        <Alert>{error}</Alert>
        {loading && <Loading />}
        {data && (data.posts.length ? (
          <PostList posts={data.posts} communities={communities} />
        ) : <div className="empty-state">
          <h2>No discussions found</h2>
          <p>Try another search or change the status filter.</p>
          {query && <button className="button secondary" type="button" onClick={() => setParams({})}>Reset filters</button>}
        </div>)}
      </section>
      <FeedAside posts={data?.posts || []} community={community} />
    </div>
  );
}

function SavedList({ saved, communities }) {
  const { data, error, loading } = useResource('/posts?' + new URLSearchParams({ ids: saved.join(',') }));
  if (loading) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  const byId = new Map(data.posts.map(post => [post._id, post]));
  const posts = saved.map(id => byId.get(id)).filter(Boolean);
  return posts.length > 0 ? <PostList posts={posts} communities={communities} />
    : <div className="empty-state"><h2>No saved discussions available</h2><p>The saved posts may have been deleted.</p></div>;
}

export function SavedPage({ communities }) {
  const { saved } = usePreferences();
  return (
    <div className="reading-width">
      <header className="page-heading"><h1>Saved threads</h1><p>Discussions you’ve bookmarked in this browser.</p></header>
      {saved.length ? <SavedList saved={saved} communities={communities} /> : (
        <section className="empty-state">
          <Bookmark size={28} aria-hidden="true" />
          <h2>No saved threads yet</h2>
          <p>Use Save on any discussion to keep it here.</p>
          <Link to="/" className="button secondary">Browse feed</Link>
        </section>
      )}
    </div>
  );
}
