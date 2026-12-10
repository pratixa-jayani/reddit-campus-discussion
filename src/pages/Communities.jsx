import { Link, useParams, useSearchParams } from 'react-router-dom';
import { communityPath, useResource } from '../api.js';
import { Alert, Loading, PostCard } from '../components.jsx';

export function CommunitiesPage() {
  const { data, error, loading } = useResource('/communities');
  return (
    <>
      <section className="intro">
        <h1>Find your community</h1>
        <p>Ask questions, share advice, and find answers from your campus.</p>
      </section>
      {loading && <Loading />}
      <Alert>{error}</Alert>
      {data?.length === 0 && <p className="panel muted">No communities are available yet.</p>}
      <ul className="community-grid">
        {data?.map(community => (
          <li key={community._id}>
            <Link to={communityPath(community._id)} className="community-card">
              <span className={'community-icon ' + community._id} aria-hidden="true">{community.initials}</span>
              <h2>{community.name}</h2>
              <p>{community.description}</p>
              <span className="card-action">Browse discussions <span aria-hidden="true">→</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function FeedFilters({ params, onChange, onReset }) {
  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const search = form.get('q').trim();
    const next = {};
    if (search) next.q = search;
    if (form.get('status')) next.status = form.get('status');
    if (form.get('sort') === 'oldest') next.sort = 'oldest';
    onChange(next);
  }

  return (
    <form className="panel filter-bar" onSubmit={submit} aria-label="Filter discussions">
      <label className="field grow">
        <span>Search</span>
        <input name="q" type="search" defaultValue={params.get('q') || ''} maxLength={120} placeholder="Search discussions" />
      </label>
      <label className="field">
        <span>Status</span>
        <select name="status" defaultValue={params.get('status') || ''}>
          <option value="">All posts</option>
          <option value="answered">Answered</option>
          <option value="open">Open</option>
        </select>
      </label>
      <label className="field">
        <span>Sort</span>
        <select name="sort" defaultValue={params.get('sort') || 'newest'}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </label>
      <div className="flex gap-2">
        <button className="button secondary" type="submit">Apply</button>
        {params.size > 0 && <button type="button" className="button quiet" onClick={onReset}>Clear</button>}
      </div>
    </form>
  );
}

export function FeedPage() {
  const { communityId } = useParams();
  const [params, setParams] = useSearchParams();
  const base = communityPath(communityId);
  const query = params.toString();
  const { data, error, loading } = useResource(base + '/posts' + (query ? '?' + query : ''));

  return (
    <>
      <Link className="back-link" to="/">← Communities</Link>
      <header className="heading-row">
        <div>
          <h1>{data?.community.name || 'Discussions'}</h1>
          {data && <p className="muted mt-2">{data.community.description}</p>}
        </div>
        {!error && <Link className="button primary" to={base + '/new'}>Create post</Link>}
      </header>
      <FeedFilters key={communityId + ':' + query} params={params}
        onChange={setParams} onReset={() => setParams({})} />
      <Alert>{error}</Alert>
      {loading && <Loading />}
      {data && (data.posts.length ? (
        <div className="post-list" aria-label="Discussions">
          {data.posts.map(post => <PostCard key={post._id} post={post} />)}
        </div>
      ) : <p className="panel muted mt-5">No discussions match this view.</p>)}
    </>
  );
}
