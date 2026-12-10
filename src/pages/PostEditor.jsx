import { ArrowUpRight, ScanSearch } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, communityPath, errorMessage, postPath, useResource } from '../api.js';
import { Alert, Loading, PostForm, Status } from '../components.jsx';

const emptyDraft = { title: '', description: '' };

function savedDraft(key) {
  try {
    const draft = JSON.parse(sessionStorage.getItem(key));
    if (typeof draft?.title === 'string' && typeof draft?.description === 'string') return draft;
  } catch {
    // The form also works when browser storage is unavailable.
  }
  return emptyDraft;
}

function SimilarThreads({ matches }) {
  if (matches === null) return null;
  return (
    <aside className="match-panel" aria-labelledby="match-heading">
      <h2 id="match-heading">Similar discussions</h2>
      {matches.length === 0 ? <p role="status">No close matches in this community.</p> : (
        <ul className="match-list">
          {matches.map(match => (
            <li key={match._id}>
              <Link className="suggested-title" to={postPath(match._id)}>{match.title}<ArrowUpRight size={16} aria-hidden="true" /></Link>
              <Status answered={match.acceptedReplyId} />
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

export function ComposePage({ communityId }) {
  const draftKey = 'campus-discussions:draft:' + communityId;
  const base = communityPath(communityId);
  const navigate = useNavigate();
  const [values, setValues] = useState(() => savedDraft(draftKey));
  const [checked, setChecked] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(values));
    } catch {
      // The in-memory draft remains available.
    }
  }, [draftKey, values]);

  async function checkSimilar() {
    const title = values.title.trim();
    if (title.length < 5) {
      setError('Enter at least 5 characters in the title before checking.');
      return;
    }
    setBusy('check');
    setError('');
    setChecked(null);
    try {
      const { data } = await api.post(base + '/similar-posts', { title });
      setChecked({ title, matches: data.matches });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy('');
    }
  }

  async function publish(event) {
    event.preventDefault();
    setBusy('publish');
    setError('');
    try {
      const { data } = await api.post(base + '/posts', values);
      try { sessionStorage.removeItem(draftKey); } catch { /* Browser storage is optional. */ }
      navigate(postPath(data._id), { replace: true, state: { notice: 'Post published.' } });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy('');
    }
  }

  const matches = checked?.title === values.title.trim() ? checked.matches : null;
  return (
    <div className="reading-width">
      <Link className="back-link" to={base}>← Back to discussions</Link>
      <header className="page-heading">
        <h1>Create a post</h1>
        <p>Add a title and check whether someone has already asked your question.</p>
      </header>
      <PostForm values={values} setValues={setValues} disabled={Boolean(busy)} onSubmit={publish}>
        <Alert>{error}</Alert>
        <div className="form-actions">
          <button className="button secondary" type="button" onClick={checkSimilar} disabled={Boolean(busy)}>
            <ScanSearch size={17} aria-hidden="true" />
            {busy === 'check' ? 'Checking…' : 'Check similar discussions'}
          </button>
          <button className="button primary" disabled={Boolean(busy)}>
            {busy === 'publish' ? 'Publishing…' : 'Publish post'}
          </button>
        </div>
        <SimilarThreads matches={matches} />
      </PostForm>
    </div>
  );
}

function EditForm({ post }) {
  const navigate = useNavigate();
  const target = postPath(post._id);
  const [values, setValues] = useState({ title: post.title, description: post.description });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.patch(target, values);
      navigate(target, { replace: true, state: { notice: 'Post updated.' } });
    } catch (error) {
      setError(errorMessage(error));
      setSaving(false);
    }
  }

  return (
    <PostForm values={values} setValues={setValues} disabled={saving} onSubmit={save}>
      <Alert>{error}</Alert>
      <div className="form-actions">
        <Link className="button secondary" to={target}>Cancel</Link>
        <button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      </div>
    </PostForm>
  );
}

export function EditPage({ postId }) {
  const { data, error, loading } = useResource(postPath(postId));
  return (
    <div className="reading-width">
      <Link className="back-link" to={postPath(postId)}>← Back to thread</Link>
      <header className="page-heading"><h1>Edit post</h1></header>
      {loading && <Loading />}
      <Alert>{error}</Alert>
      {data && <EditForm post={data.post} />}
    </div>
  );
}
