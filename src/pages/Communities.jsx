import { ArrowRight, Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { communityPath } from '../api.js';
import { Alert, CommunityAvatar, Loading } from '../components.jsx';

export function CommunitiesPage({ data, error, loading }) {
  const [params] = useSearchParams();
  const composing = params.get('action') === 'post';
  return (
    <>
      <header className="page-heading">
        <h1>{composing ? 'Choose a community' : 'Communities'}</h1>
        <p>{composing ? 'Select where you want to publish your post.' : 'Find a place to ask questions and share answers.'}</p>
      </header>
      {loading && <Loading />}
      <Alert>{error}</Alert>
      {data?.length === 0 && <p className="panel muted">No communities are available yet.</p>}
      <ul className="community-grid">
        {data?.map(community => (
          <li key={community._id}>
            <Link to={communityPath(community._id) + (composing ? '/new' : '')} className="community-card">
              <CommunityAvatar community={community} />
              <h2>{community.name}</h2>
              <p>{community.description}</p>
              <span className="card-action">
                {composing ? 'Create post' : 'Browse discussions'}
                {composing ? <Plus size={17} aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
