import { Link } from 'react-router-dom';
import { postPath } from './api.js';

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

export function PostCard({ post }) {
  return (
    <article className="post-card">
      <div className="post-meta"><Status answered={post.acceptedReplyId} /><DateLabel value={post.createdAt} /></div>
      <h2><Link className="post-link" to={postPath(post._id)}>{post.title}</Link></h2>
      <p className="muted mt-1 line-clamp-2 wrap-anywhere">{post.description}</p>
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
        <span>Title</span>
        <input name="title" value={values.title} onChange={handleChange} required minLength={5}
          maxLength={120} disabled={disabled} placeholder="What would you like to ask?" />
      </label>
      <label className="field">
        <span>Description</span>
        <textarea name="description" value={values.description} onChange={handleChange} required
          minLength={10} maxLength={2000} rows={6} disabled={disabled}
          placeholder="Add context so others can help." />
      </label>
      {children}
    </form>
  );
}
