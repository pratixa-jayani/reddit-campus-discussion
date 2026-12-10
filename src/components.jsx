import { ArrowBigDown, ArrowBigUp, Bookmark, Check, MessageCircle, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, communityPath, errorMessage, postPath } from './api.js';
import { usePreferences } from './preferences.jsx';

export function Alert({ children }) {
  if (!children) return null;
  return <p role="alert" className="alert">{children}</p>;
}

export function Loading() {
  return <p role="status" className="muted py-6">Loading…</p>;
}

export function Status({ answered }) {
  return <span className={answered ? 'status status-answered' : 'status'}>
    {answered ? 'Answered' : 'Open'}
  </span>;
}

export function DateLabel({ value }) {
  const time = new Date(value);
  const date = time.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return <time dateTime={value}>{date}</time>;
}

export function CommunityAvatar({ community }) {
  return <span className={'community-icon ' + community._id} aria-hidden="true">{community.initials}</span>;
}

export function JoinButton({ community }) {
  const { joined, toggleJoined } = usePreferences();
  const isJoined = joined.includes(community._id);
  const Icon = isJoined ? Check : Plus;
  return <button className="join-button" type="button" aria-pressed={isJoined}
    aria-label={(isJoined ? 'Leave ' : 'Join ') + community.name} onClick={() => toggleJoined(community._id)}>
    <Icon size={15} aria-hidden="true" /> {isJoined ? 'Joined' : 'Join'}
  </button>;
}

function VoteControl({ post }) {
  const [voted, setVoted] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const score = voted?.score ?? post.score;
  const viewerVote = voted?.viewerVote ?? post.viewerVote;

  async function vote(direction) {
    setPending(true);
    setError('');
    try {
      const value = viewerVote === direction ? 0 : direction;
      const { data } = await api.patch(postPath(post._id) + '/vote', { value });
      setVoted(data);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="vote-control" role="group" aria-label="Vote on this discussion">
        <button type="button" aria-label="Upvote" aria-pressed={viewerVote === 1} onClick={() => vote(1)} disabled={pending}>
          <ArrowBigUp size={20} aria-hidden="true" />
        </button>
        <output aria-label="Vote score">{score ?? 0}</output>
        <button type="button" aria-label="Downvote" aria-pressed={viewerVote === -1} onClick={() => vote(-1)} disabled={pending}>
          <ArrowBigDown size={20} aria-hidden="true" />
        </button>
      </div>
      {error && <span className="vote-error" role="alert">{error}</span>}
    </>
  );
}

export function PostActions({ post, inThread = false }) {
  const { saved, toggleSaved } = usePreferences();
  const isSaved = saved.includes(post._id);
  const replyCount = post.replyCount ?? post.replies?.length ?? 0;
  const replyLabel = replyCount + (replyCount === 1 ? ' reply' : ' replies');

  return (
    <div className="post-actions">
      <VoteControl post={post} />
      <Link className="action-pill" to={(inThread ? '' : postPath(post._id)) + '#replies-heading'}>
        <MessageCircle size={17} aria-hidden="true" /> <span>{replyLabel}</span>
      </Link>
      <button className="action-pill" type="button" aria-pressed={isSaved}
        aria-label={isSaved ? 'Remove from saved' : 'Save thread'} onClick={() => toggleSaved(post._id)}>
        <Bookmark size={17} aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} />
        <span>{isSaved ? 'Saved' : 'Save'}</span>
      </button>
    </div>
  );
}

export function PostCard({ post, community }) {
  return (
    <article className="post-card">
      <div className="post-meta">
        {community && <Link to={communityPath(community._id)} className="post-community">
          <CommunityAvatar community={community} />{community.name}
        </Link>}
        <DateLabel value={post.createdAt} />
        <span className="post-status"><Status answered={post.acceptedReplyId} /></span>
      </div>
      <h2><Link className="post-link" to={postPath(post._id)}>{post.title}</Link></h2>
      <p className="muted mt-1.5 line-clamp-2 wrap-anywhere">{post.description}</p>
      <PostActions post={post} />
    </article>
  );
}

export function PostForm({ values, setValues, disabled, onSubmit, children }) {
  function handleChange(event) {
    const { name, value } = event.target;
    setValues(current => ({ ...current, [name]: value }));
  }

  return (
    <form className="panel form-stack" onSubmit={onSubmit}>
      <label className="field">
        <span className="field-label">Title <small>{values.title.length}/120</small></span>
        <input name="title" value={values.title} onChange={handleChange} required minLength={5}
          maxLength={120} disabled={disabled} placeholder="What would you like to ask?" />
      </label>
      <label className="field">
        <span className="field-label">Description <small>{values.description.length}/2000</small></span>
        <textarea name="description" value={values.description} onChange={handleChange} required
          minLength={10} maxLength={2000} rows={6} disabled={disabled}
          placeholder="Add context so others can help." />
      </label>
      {children}
    </form>
  );
}
