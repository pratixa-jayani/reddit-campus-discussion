import { ArrowRight, Bookmark, GraduationCap, MessagesSquare, ScanSearch } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <>
      <section className="about-hero">
        <div>
          <h1>About reddit-campus Discussion</h1>
          <p>A campus forum for asking questions, sharing answers, and finding the groups that matter to you.</p>
          <Link className="button primary" to="/communities">
            Explore communities <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="about-symbol" aria-hidden="true">
          <GraduationCap size={96} strokeWidth={1.35} />
          <MessagesSquare size={36} strokeWidth={1.6} />
        </div>
      </section>
      <div className="about-features">
        <article className="panel">
          <ScanSearch size={24} aria-hidden="true" />
          <h2>Find an existing answer</h2>
          <p className="muted">Check for similar discussions while writing a post and open an accepted answer when available.</p>
        </article>
        <article className="panel">
          <Bookmark size={24} aria-hidden="true" />
          <h2>Keep useful threads</h2>
          <p className="muted">Save threads and join communities to find them again in this browser.</p>
        </article>
      </div>
      <p className="about-credit muted">Full Stack Development exam project. Benchmark platform: Reddit.</p>
    </>
  );
}
