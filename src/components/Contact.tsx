import { githubStats } from '../data/github';

interface ContactProps {
  showToast: (msg: string) => void;
}

export default function Contact({ showToast }: ContactProps) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(githubStats.username);
      showToast(`Copied @${githubStats.username} to clipboard`);
    } catch {
      showToast(`GitHub: ${githubStats.username}`);
    }
  };

  return (
    <section id="contact">
      <div className="contact-box">
        <h2>Want to build something?</h2>
        <p>
          Open to collaborations, interesting problems, and cool side-quests involving games, ML, or
          interactive systems.
        </p>

        <div className="contact-actions">
          <a
            className="btn btn-primary"
            href="https://linkedin.com/in/faisal-fayaz"
            target="_blank"
            rel="noopener noreferrer"
          >
            Message me on LinkedIn
          </a>
          <button type="button" className="btn btn-ghost" onClick={handleCopy}>
            Copy @{githubStats.username}
          </button>
        </div>
      </div>
    </section>
  );
}
