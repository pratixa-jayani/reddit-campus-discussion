import { ArrowLeft, ArrowRight, Check, Compass, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { communityTopic, topics } from '../../shared/community-topics.js';
import { api, communityPath, errorMessage } from '../api.js';
import { Alert, CommunityAvatar, JoinButton, Loading } from '../components.jsx';
import { usePreferences } from '../preferences.jsx';

function DirectoryCard({ community, composing }) {
  const to = communityPath(community._id) + (composing ? '/new' : '');
  return (
    <li className="directory-card">
      <div className="directory-card-top">
        <CommunityAvatar community={community} />
        <Link className="directory-name" to={to}>{community.name}</Link>
        {!composing && <JoinButton community={community} />}
      </div>
      <p>{community.description}</p>
      <Link to={to} className="directory-open" aria-label={(composing ? 'Create post in ' : 'Visit ') + community.name}>
        {composing ? 'Create post' : 'Visit community'}<ArrowRight size={16} aria-hidden="true" />
      </Link>
    </li>
  );
}

export function CommunitiesPage({ data, error, loading }) {
  const [params, setParams] = useSearchParams();
  const { joined } = usePreferences();
  const composing = params.get('action') === 'post';
  const selection = params.get('topic') || '';
  const displayed = (data || []).filter(community => {
    if (selection === 'joined') return joined.includes(community._id);
    return !selection || selection === communityTopic(community).id;
  });
  const groups = selection
    ? [{ id: selection, name: selection === 'joined' ? 'Joined communities' : topics.find(topic => topic.id === selection)?.name }]
    : topics;

  function chooseFilter(value) {
    const next = new URLSearchParams(params);
    if (value) next.set('topic', value);
    else next.delete('topic');
    setParams(next);
  }

  return (
    <>
      <header className="directory-heading">
        <div>
          <h1>{composing ? 'Choose a community' : 'Explore communities'}</h1>
          <p>{composing ? 'Select where to publish your post.' : 'Browse campus groups by topic and join the ones that interest you.'}</p>
        </div>
        {!composing && <Link className="button primary" to="/communities/new">
          <Plus size={18} aria-hidden="true" /> Start a community
        </Link>}
      </header>
      <div className="topic-filters" role="group" aria-label="Community categories">
        {[{ id: '', name: 'All topics' }, { id: 'joined', name: 'Joined' }, ...topics].map(topic => (
          <button type="button" key={topic.id} aria-pressed={selection === topic.id} onClick={() => chooseFilter(topic.id)}>
            {topic.name}
          </button>
        ))}
      </div>
      {loading && <Loading />}
      <Alert>{error}</Alert>
      {data && displayed.length === 0 && <div className="empty-state">
        <Compass size={24} aria-hidden="true" />
        <h2>{selection === 'joined' ? 'No joined communities' : 'No communities in this topic yet'}</h2>
        <button type="button" className="button secondary" onClick={() => chooseFilter('')}>Browse all topics</button>
      </div>}
      {groups.map(group => {
        const matching = selection ? displayed : displayed.filter(community => communityTopic(community).id === group.id);
        if (!matching.length) return null;
        return <section className="directory-section" key={group.id}>
          <h2>{group.name}</h2>
          <ul className="community-grid">
            {matching.map(community => <DirectoryCard key={community._id} community={community} composing={composing} />)}
          </ul>
        </section>;
      })}
    </>
  );
}

export function CreateCommunityPage({ onCreated }) {
  const [topic, setTopic] = useState('');
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { toggleJoined } = usePreferences();

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/communities', { name, description, topic });
      onCreated(data);
      toggleJoined(data._id);
      navigate(communityPath(data._id), { replace: true });
    } catch (error) {
      setError(errorMessage(error));
      setBusy(false);
    }
  }

  return <div className="reading-width">
    <Link to="/communities" className="back-link">← Explore communities</Link>
    <header className="page-heading">
      <h1>Start a community</h1>
      <p>Step {step} of 2</p>
    </header>
    {step === 1 ? <section className="panel community-setup">
      <h2>Pick a topic</h2>
      <p className="muted">Your topic determines where the community appears in Explore.</p>
      <div className="topic-options" role="group" aria-label="Select a community topic">
        {topics.map(option => <button type="button" key={option.id} aria-pressed={topic === option.id}
          onClick={() => setTopic(option.id)}>
          {option.name}{topic === option.id && <Check size={17} aria-hidden="true" />}
        </button>)}
      </div>
      <div className="form-actions">
        <Link to="/communities" className="button secondary">Cancel</Link>
        <button type="button" className="button primary" disabled={!topic} onClick={() => setStep(2)}>
          Next <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section> : <form className="panel form-stack" onSubmit={create}>
      <div>
        <h2>Name and describe your community</h2>
        <p className="muted">Topic: {topics.find(option => option.id === topic)?.name}</p>
      </div>
      <label className="field"><span>Community name</span>
        <input name="name" value={name} onChange={event => setName(event.target.value)}
          disabled={busy} required minLength={3} maxLength={48} />
      </label>
      <label className="field"><span>Description</span>
        <textarea name="description" value={description} onChange={event => setDescription(event.target.value)}
          disabled={busy} required minLength={10} maxLength={180} rows={4} />
      </label>
      <Alert>{error}</Alert>
      <div className="form-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={() => setStep(1)}>
          <ArrowLeft size={16} aria-hidden="true" /> Back
        </button>
        <button className="button primary" disabled={busy}>{busy ? 'Creating…' : 'Create community'}</button>
      </div>
    </form>}
  </div>;
}
