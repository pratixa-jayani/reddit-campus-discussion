import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom';
import { useResource } from './api.js';
import { Layout } from './Layout.jsx';
import { PreferencesProvider } from './preferences.jsx';
import { AboutPage } from './pages/About.jsx';
import { CommunitiesPage, CreateCommunityPage } from './pages/Communities.jsx';
import { FeedPage, SavedPage } from './pages/Feed.jsx';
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
  const communities = useResource('/communities');
  return (
    <PreferencesProvider>
      <Layout communities={communities.data || []}>
        <Routes>
          <Route path="/" element={<FeedPage communities={communities.data || []} />} />
          <Route path="/communities" element={<CommunitiesPage {...communities} />} />
          <Route path="/communities/new" element={<CreateCommunityPage
            onCreated={community => communities.updateData(current => [...(current || []), community])} />} />
          <Route path="/communities/:communityId" element={<FeedPage communities={communities.data || []} />} />
          <Route path="/saved" element={<SavedPage communities={communities.data || []} />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/communities/:communityId/new" element={<ComposerRoute />} />
          <Route path="/posts/:postId" element={<ThreadRoute />} />
          <Route path="/posts/:postId/edit" element={<EditRoute />} />
          <Route path="*" element={<section className="panel">
            <h1 className="text-2xl font-bold">Page not found</h1>
            <Link className="text-link mt-3 inline-block" to="/">Back to feed</Link>
          </section>} />
        </Routes>
      </Layout>
    </PreferencesProvider>
  );
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
