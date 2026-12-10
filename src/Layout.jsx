import { useEffect } from 'react';
import { ArrowUpRight, Bookmark, House, LayoutGrid, MessagesSquare, Plus, Search } from 'lucide-react';
import { Link, NavLink, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { communityPath } from './api.js';
import { CommunityAvatar } from './components.jsx';

const navigation = [
  { to: '/', label: 'Feed', icon: House },
  { to: '/communities', label: 'Communities', icon: LayoutGrid },
  { to: '/saved', label: 'Saved', icon: Bookmark },
];

function Navigation({ label, className }) {
  return <nav aria-label={label} className={className}>
    {navigation.map(({ to, label, icon: Icon }) => (
      <NavLink key={to} to={to} end className="nav-link">
        <Icon size={19} aria-hidden="true" /><span>{label}</span>
      </NavLink>
    ))}
  </nav>;
}

export function Layout({ communities, children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const active = matchPath('/communities/:communityId/*', location.pathname);
  const newPath = active ? communityPath(active.params.communityId) + '/new' : '/communities?action=post';
  const search = location.pathname === '/' ? new URLSearchParams(location.search).get('q') || '' : '';

  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  function searchPosts(event) {
    event.preventDefault();
    const term = new FormData(event.currentTarget).get('q').trim();
    navigate(term ? '/?' + new URLSearchParams({ q: term }) : '/');
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true"><MessagesSquare size={22} strokeWidth={2.4} /></span>
            <span>Campus <span className="brand-sub">Discussions</span></span>
          </Link>
          <form key={search} onSubmit={searchPosts} className="global-search" role="search" aria-label="Search all discussions">
            <button className="search-icon" type="submit" aria-label="Search"><Search size={19} aria-hidden="true" /></button>
            <input name="q" type="search" aria-label="Search all discussions" placeholder="Search discussions" defaultValue={search} maxLength={120} />
          </form>
          <Link to={newPath} className="button primary header-action"><Plus size={18} aria-hidden="true" /> New post</Link>
        </div>
      </header>
      <div className="app-grid">
        <aside className="sidebar">
          <Navigation label="Main navigation" className="main-nav" />
          <section className="sidebar-community" aria-labelledby="sidebar-community-title">
            <div>
              <h2 id="sidebar-community-title">Communities</h2>
              <Link aria-label="Browse all communities" to="/communities" className="icon-link"><ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
            {communities.map(community => (
              <NavLink key={community._id} to={communityPath(community._id)} className="community-nav">
                <CommunityAvatar community={community} /><span>{community.name}</span>
              </NavLink>
            ))}
          </section>
        </aside>
        <main id="main-content" className="page" tabIndex={-1}>{children}</main>
      </div>
      <Navigation label="Mobile navigation" className="mobile-nav" />
    </>
  );
}
