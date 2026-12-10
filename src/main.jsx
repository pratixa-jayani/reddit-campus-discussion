import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom';
import { CommunitiesPage, FeedPage } from './pages/Communities.jsx';
import { ComposePage, EditPage } from './pages/PostEditor.jsx';
import { ThreadPage } from './pages/Thread.jsx';
import './styles.css';

function ComposerRoute() {
  const { communityId } = useParams();
  return <ComposePage key={communityId} communityId={communityId} />;
}

function ThreadRoute() {
  const { postId } = useParams();
  return <ThreadPage key={postId} postId={postId} />;
}

function EditRoute() {
  const { postId } = useParams();
  return <EditPage key={postId} postId={postId} />;
}

function App() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">cd</span>
            Campus Discussions
          </Link>
          <nav aria-label="Main navigation"><Link className="nav-link" to="/">Communities</Link></nav>
        </div>
      </header>
      <main id="main-content" className="page" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<CommunitiesPage />} />
          <Route path="/communities/:communityId" element={<FeedPage />} />
          <Route path="/communities/:communityId/new" element={<ComposerRoute />} />
          <Route path="/posts/:postId" element={<ThreadRoute />} />
          <Route path="/posts/:postId/edit" element={<EditRoute />} />
          <Route path="*" element={<section className="panel">
            <h1 className="text-2xl font-bold">Page not found</h1>
            <Link className="text-link mt-3 inline-block" to="/">Browse communities</Link>
          </section>} />
        </Routes>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
