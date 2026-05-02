import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Code2, Feather, Github, Heart, Leaf, Users } from 'lucide-react';
import PageShell from '../components/PageShell';
import cloudIcon from '../Assets/cloudicon.png';

const EASE_OUT = [0.23, 1, 0.32, 1];

const BELIEFS = [
  { icon: Users, title: 'One person, not a room', text: 'Big gatherings are easier when you know who to say hi to first. We point you to the people who share what you love.' },
  { icon: Feather, title: 'Quiet is allowed', text: 'Breathing, sounds, games and a gentle chat buddy for when you need a minute to yourself.' },
  { icon: Leaf, title: 'No pressure, ever', text: 'No likes, no follower counts, no “seen” anxiety. Reply when you’re ready, or not at all.' }
];

const STACK = [
  ['Frontend', 'React 19, Vite, Tailwind CSS, Framer Motion, React Router'],
  ['Backend', 'Node.js, Express, MongoDB with Mongoose, JWT auth'],
  ['Real time', 'Socket.io for live event rooms, nearby pings and chat'],
  ['Matching', 'Weighted Jaccard similarity across 7 interest areas, with geo queries for nearby people'],
  ['Extras', 'Gemini-powered companion, QR invites, canvas games, audio streamed from a CDN']
];

const rise = (i) => ({
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { delay: i * 0.06, duration: 0.35, ease: EASE_OUT }
});

export default function AboutUs() {
  return (
    <PageShell accent="about" title="About Social-ish" icon={Heart} subtitle="Just the right amount of social." width="max-w-4xl">
      <motion.section {...rise(0)} className="paper-card relative overflow-hidden p-7 text-center sm:p-10">
        <img src={cloudIcon} alt="" aria-hidden="true" className="pointer-events-none absolute -left-6 -top-4 w-28 opacity-40" />
        <img src={cloudIcon} alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-4 w-36 opacity-30" />
        <p className="relative mx-auto max-w-2xl font-darumadrop text-3xl leading-snug text-ink sm:text-4xl">
          A gentle way to meet people at the places you already go.
        </p>
        <p className="relative mx-auto mt-4 max-w-xl text-ink-soft sm:text-lg">
          Social-ish started from a simple feeling: walking into a crowded room and not knowing where to stand.
          So we built a space where connections happen naturally and at your own pace, for introverts and anyone who likes things a little quieter.
        </p>
      </motion.section>

      <section className="mt-10 grid gap-4 sm:grid-cols-3" aria-label="What we believe">
        {BELIEFS.map(({ icon: Icon, title, text }, i) => (
          <motion.div key={title} {...rise(i + 1)} className="paper-card p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              <Icon size={22} />
            </span>
            <h2 className="mt-3 font-extrabold text-ink">{title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{text}</p>
          </motion.div>
        ))}
      </section>

      <motion.section {...rise(1)} className="paper-card mt-10 p-6 sm:p-8" aria-labelledby="stack-title">
        <h2 id="stack-title" className="flex items-center gap-2 font-darumadrop text-3xl text-ink">
          <Code2 size={24} className="text-[var(--accent-ink)]" /> How it’s built
        </h2>
        <dl className="mt-5 divide-y divide-paper-line">
          {STACK.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr]">
              <dt className="text-sm font-extrabold uppercase tracking-[0.14em] text-ink-faint">{label}</dt>
              <dd className="text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </motion.section>

      <motion.section {...rise(1)} className="mt-10 flex flex-col items-center gap-4 rounded-[1.5rem] border border-dashed border-[var(--accent)] bg-[var(--accent-soft)]/60 p-7 text-center sm:flex-row sm:text-left">
        <div className="flex-1">
          <p className="font-darumadrop text-3xl text-ink">Made with care by Saksham</p>
          <p className="mt-1 text-ink-soft">Designed and built end to end, from the matching algorithm to the paper cutout look.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <a href="https://github.com/Saksham0121/Social-ish" target="_blank" rel="noreferrer" className="btn-primary">
            <Github size={18} /> See the code
          </a>
          <Link to="/findpeople" className="btn-ghost">Try matching</Link>
        </div>
      </motion.section>
    </PageShell>
  );
}
