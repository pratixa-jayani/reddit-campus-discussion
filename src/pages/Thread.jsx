import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, communityPath, errorMessage, postPath, useResource } from '../api.js';
import { Alert, DateLabel, Loading, Status } from '../components.jsx';

function ReplyList({ post, busy, onAccept }) {
  const accepted = post.replies.find(reply => reply._id === post.acceptedReplyId);
  const remaining = post.replies.filter(reply => reply._id !== post.acceptedReplyId);
  if (!post.replies.length) return <p className="muted">No replies yet.</p>;

  return (
    <ul className="reply-list">
      {(accepted ? [accepted, ...remaining] : remaining).map(reply => {
        const isAccepted = reply._id === post.acceptedReplyId;
        return (
          <li key={reply._id} className={isAccepted ? 'reply accepted' : 'reply'}>
            <div className="post-meta">
              {isAccepted && <span className="status status-answered">Accepted answer</span>}
              <DateLabel value={reply.createdAt} />
            </div>
            <p className="my-3 whitespace-pre-wrap wrap-anywhere">{reply.text}</p>
            <button className="text-link" type="button" disabled={Boolean(busy)}
              onClick={() => onAccept(isAccepted ? null : reply._id)}>
              {isAccepted ? 'Unmark as accepted' : 'Mark as accepted'}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function ThreadPage({ postId }) {
  const route = postPath(postId);
  const navigate = useNavigate();
  const location = useLocation();
  const { data, error, loading, updateData } = useResource(route);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState(location.state?.notice || '');
  const [actionError, setActionError] = useState('');

  async function save(action, request, notice) {
    setBusy(action);
    setMessage('');
    setActionError('');
    try {
      const { data: post } = await request();
      updateData(current => ({ ...current, post }));
      if (action === 'reply') setReply('');
      setMessage(notice);
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setBusy('');
    }
  }

  async function removePost() {
    if (!window.confirm('Delete this post and all its replies?')) return;
    setBusy('delete');
    setMessage('');
    setActionError('');
    try {
      await api.delete(route);
      navigate(communityPath(data.post.communityId), { replace: true });
    } catch (error) {
      setActionError(errorMessage(error));
      setBusy('');
    }
  }

  if (loading) return <Loading />;
  if (error) return <><Link className="back-link" to="/">← Communities</Link><Alert>{error}</Alert></>;

  const { post, community } = data;
  return (
    <div className="reading-width">
      <Link className="back-link" to={communityPath(post.communityId)}>← {community?.name || 'Discussions'}</Link>
      <article className="panel thread-content">
        <div className="post-meta"><Status answered={post.acceptedReplyId} /><DateLabel value={post.createdAt} /></div>
        <h1 className="mt-3 wrap-anywhere">{post.title}</h1>
        <p className="thread-description whitespace-pre-wrap wrap-anywhere">{post.description}</p>
        <div className="form-actions justify-start!">
          {!busy && <Link className="button secondary" to={route + '/edit'}>Edit post</Link>}
          <button type="button" className="button danger" onClick={removePost} disabled={Boolean(busy)}>
            {busy === 'delete' ? 'Deleting…' : 'Delete post'}
          </button>
        </div>
      </article>
      {message && <p role="status" className="notice">{message}</p>}
      <Alert>{actionError}</Alert>
      <section className="replies" aria-labelledby="replies-heading">
        <h2 id="replies-heading">Replies ({post.replies.length})</h2>
        <ReplyList post={post} busy={busy} onAccept={replyId => save(
          'accept', () => api.patch(route + '/accepted-answer', { replyId }),
          replyId ? 'Answer accepted.' : 'Accepted answer cleared.',
        )} />
        <form className="panel form-stack" onSubmit={event => {
          event.preventDefault();
          save('reply', () => api.post(route + '/replies', { text: reply }), 'Reply added.');
        }}>
          <label className="field">
            <span>Add a reply</span>
            <textarea value={reply} onChange={event => setReply(event.target.value)}
              required minLength={2} maxLength={1000} rows={3} disabled={Boolean(busy)} />
          </label>
          <button className="button primary self-start" disabled={Boolean(busy)}>
            {busy === 'reply' ? 'Sending…' : 'Post reply'}
          </button>
        </form>
      </section>
    </div>
  );
}
