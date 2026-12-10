import { useEffect } from 'react';
import { ArrowUpRight, Bookmark, Compass, House, Info, Moon, Plus, Search, Sun } from 'lucide-react';
import { Link, NavLink, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { communityPath } from './api.js';
import { CommunityAvatar } from './components.jsx';
import { usePreferences } from './preferences.jsx';

const navigation = [
  { to: '/', label: 'Feed', icon: House },
  { to: '/communities', label: 'Explore', icon: Compass },
  { to: '/saved', label: 'Saved', icon: Bookmark },
  { to: '/about', label: 'About', icon: Info },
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
  const { joined, theme, toggleTheme } = usePreferences();
  const active = matchPath('/communities/:communityId/*', location.pathname);
  const activeId = active?.params.communityId;
  const newPath = activeId && activeId !== 'new' ? communityPath(activeId) + '/new' : '/communities?action=post';
  const search = location.pathname === '/' ? new URLSearchParams(location.search).get('q') || '' : '';
  const shortcuts = joined.length ? communities.filter(community => joined.includes(community._id)) : communities;
  const ThemeIcon = theme === 'dark' ? Sun : Moon;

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
            <img src="/campus-mark.svg" className="brand-mark" alt="" />
            <span>reddit-campus <span className="brand-sub">Discussion</span></span>
          </Link>
          <form key={search} onSubmit={searchPosts} className="global-search" role="search" aria-label="Search all discussions">
            <button className="search-icon" type="submit" aria-label="Search"><Search size={19} aria-hidden="true" /></button>
            <input name="q" type="search" aria-label="Search all discussions" placeholder="Search discussions" defaultValue={search} maxLength={120} />
          </form>
          <div className="header-controls">
            <button type="button" className="theme-control icon-link" onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
              <ThemeIcon size={19} aria-hidden="true" />
            </button>
            <Link to={newPath} className="button primary"><Plus size={18} aria-hidden="true" /> New post</Link>
          </div>
        </div>
      </header>
      <div className="app-grid">
        <aside className="sidebar">
          <Navigation label="Main navigation" className="main-nav" />
          <NavLink to="/communities/new" className="nav-link">
            <Plus size={19} aria-hidden="true" /><span>Start a community</span>
          </NavLink>
          <section className="sidebar-community" aria-labelledby="sidebar-community-title">
            <div>
              <h2 id="sidebar-community-title">{joined.length ? 'Joined communities' : 'Communities'}</h2>
              <Link aria-label="Browse all communities" to="/communities" className="icon-link"><ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
            {shortcuts.map(community => (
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
