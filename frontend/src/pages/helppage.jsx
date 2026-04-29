import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Feather, Gamepad2, Heart, LifeBuoy, MessageCircle, Music, Search, Snowflake, Users } from 'lucide-react';
import PageShell from '../components/PageShell';
import Segmented from '../components/Segmented';

const EASE_OUT = [0.23, 1, 0.32, 1];

const STEPS = [
  { title: 'Tell us what you like', text: 'Tap the interests that feel like you. Seven small questions, no essays.', to: '/interests', cta: 'Pick interests' },
  { title: 'Join your gathering', text: 'Type the 6-letter code or scan the QR at your event, or scan for people nearby.', to: '/findpeople', cta: 'Find my people' },
  { title: 'Say hi, gently', text: 'Borrow an opener from Icebreakers, send a friend request, and chat when you’re ready.', to: '/icebreakers', cta: 'Get an opener' }
];

const CORNERS = [
  { icon: Feather, name: 'Calm Zone', text: 'Breathing, grounding and a sound mixer.', to: '/calmzone' },
  { icon: Snowflake, name: 'Icebreakers', text: 'Light, curious and deep questions.', to: '/icebreakers' },
  { icon: Music, name: 'Music Moods', text: 'Seven playlists that play right there.', to: '/mood' },
  { icon: Gamepad2, name: 'Arcade', text: 'Four tiny games for restless hands.', to: '/games' },
  { icon: Users, name: 'Find My People', text: 'Matches by shared interests.', to: '/findpeople' },
  { icon: Heart, name: 'Interests', text: 'What your matches are based on.', to: '/interests' }
];

const TOPICS = [
  { value: 'all', label: 'All' },
  { value: 'start', label: 'Starting out' },
  { value: 'matching', label: 'Matching' },
  { value: 'privacy', label: 'Privacy' },
  { value: 'calm', label: 'Feeling calm' }
];

const FAQS = [
  { topic: 'start', q: 'Who is Social-ish for?', a: 'Anyone who finds big gatherings a lot: introverts, shy people, or anyone who would rather meet one like-minded person than work the whole room.' },
  { topic: 'start', q: 'Do I have to talk to anyone?', a: 'Not at all. Calm Zone, Music Moods, the Arcade and Ask Socialish all work on your own. Find My People is there when you feel like it.' },
  { topic: 'start', q: 'What is the social battery on the home page?', a: 'A quick “how are you feeling today” check. Pick Low, Okay or Charged and the home page points you to the corners that fit. It resets every day and is saved only on your device.' },
  { topic: 'matching', q: 'How are matches worked out?', a: 'Each of your seven interest areas is compared with the other person’s, counting only the areas you have both answered. Areas like hobbies and friend qualities count a bit more. The more you share, the higher the match percentage.' },
  { topic: 'matching', q: 'What is an event code?', a: 'The host starts an event and gets a 6-letter code and a QR. Everyone who joins sees who else is in the room and how well you match. Codes end on their own after 12 hours.' },
  { topic: 'matching', q: 'Why don’t I see any matches?', a: 'Add your interests first, since matching needs something to compare. If nobody shows up, people may not have joined yet. The list updates on its own when someone arrives.' },
  { topic: 'privacy', q: 'Does Social-ish track my location?', a: 'Only while you scan nearby, and only to find people within about 150 metres. Others see a rough distance like “40m away”, never where you are.' },
  { topic: 'privacy', q: 'What can a match see about me?', a: 'Your name, username, status, avatar and the interests you share. Your email, phone number and birthday stay private.' },
  { topic: 'privacy', q: 'Can I remove a friend?', a: 'Yes. Open Friends and tap Remove. They aren’t told, and you won’t be matched with anyone you are already friends with.' },
  { topic: 'calm', q: 'I feel overwhelmed at an event. What can I do?', a: 'Open Calm Zone. Breathe walks you through slow breathing, Ground does the 5-4-3-2-1 exercise, and Escape sets up a pretend phone call so you can step outside.' },
  { topic: 'calm', q: 'Can I listen to sounds while I do other things?', a: 'Yes. Mix rain, waves, café chatter and more in Calm Zone. Sounds fade in gently and you can set each one’s volume.' }
];

export default function HelpAndSupport() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  const [open, setOpen] = useState(null);
  const needle = query.trim().toLowerCase();
  const shown = FAQS.filter((f) => (topic === 'all' || f.topic === topic) && (!needle || `${f.q} ${f.a}`.toLowerCase().includes(needle)));

  return (
    <PageShell accent="help" title="Help & Support" icon={LifeBuoy} subtitle="Take your time. Everything here works at your own pace." width="max-w-4xl">
      <label className="relative mx-auto block max-w-lg">
        <span className="sr-only">Search help</span>
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setTopic('all'); }}
          placeholder="Search, e.g. location, event code"
          className="paper-input !rounded-full !bg-paper-card pl-12 shadow-sm"
        />
      </label>

      {!needle && (
        <>
          <section className="mt-12" aria-labelledby="start-title">
            <h2 id="start-title" className="text-center font-darumadrop text-3xl text-ink">Start here</h2>
            <ol className="mt-6 grid gap-4 sm:grid-cols-3">
              {STEPS.map((step, i) => (
                <motion.li
                  key={step.title}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06, duration: 0.3, ease: EASE_OUT }}
                  className="paper-card flex flex-col p-5"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] font-darumadrop text-xl text-[var(--accent-ink)]">{i + 1}</span>
                  <h3 className="mt-3 font-extrabold text-ink">{step.title}</h3>
                  <p className="mt-1 flex-1 text-sm text-ink-soft">{step.text}</p>
                  <Link to={step.to} className="mt-4 text-sm font-extrabold text-[var(--accent-ink)] underline-offset-4 hover:underline">{step.cta} →</Link>
                </motion.li>
              ))}
            </ol>
          </section>

          <section className="mt-12" aria-labelledby="corners-title">
            <h2 id="corners-title" className="text-center font-darumadrop text-3xl text-ink">Find your corner</h2>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {CORNERS.map(({ icon: Icon, name, text, to }) => (
                <Link key={name} to={to} className="group paper-card flex items-start gap-3 p-4 transition-transform duration-200 hover:-translate-y-0.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)] transition-transform duration-200 group-hover:rotate-[-6deg]">
                    <Icon size={20} />
                  </span>
                  <span>
                    <span className="block font-extrabold text-ink">{name}</span>
                    <span className="block text-xs text-ink-soft sm:text-sm">{text}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="mt-12" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-center font-darumadrop text-3xl text-ink">{needle ? `Results for “${query.trim()}”` : 'Questions people ask'}</h2>
        {!needle && <div className="mt-5"><Segmented id="help-topics" label="FAQ topic" options={TOPICS} value={topic} onChange={(t) => { setTopic(t); setOpen(null); }} /></div>}
        <div className="mt-6 grid gap-3">
          {shown.map((f) => (
            <FaqItem key={f.q} faq={f} open={open === f.q} onToggle={() => setOpen(open === f.q ? null : f.q)} />
          ))}
          {!shown.length && (
            <p className="paper-card p-6 text-center text-ink-soft">Nothing matches that yet. Try another word, or ask Socialish below.</p>
          )}
        </div>
      </section>

      <section className="paper-card mt-12 grid items-center gap-6 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
        <div className="relative mx-auto flex h-28 w-28 items-center justify-center" aria-hidden="true">
          <span className="breathe-ring absolute inset-0 rounded-full bg-[var(--accent-soft)]" />
          <span className="relative h-10 w-10 rounded-full bg-[var(--accent)]" />
        </div>
        <div className="text-center sm:text-left">
          <h2 className="font-darumadrop text-3xl text-ink">Still stuck?</h2>
          <p className="mt-1 text-ink-soft">
            Take one slow breath with the circle. Then tap <b className="text-ink">Ask Socialish</b> in the corner of the home page. It’s a gentle helper you can ask anything.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Link to="/" className="btn-primary"><MessageCircle size={18} /> Go to Ask Socialish</Link>
            <Link to="/aboutus" className="btn-ghost">About Social-ish</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

function FaqItem({ faq, open, onToggle }) {
  const id = `faq-${faq.q.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <motion.div layout="position" className="paper-card overflow-hidden">
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={id} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
        <span className="font-extrabold text-ink">{faq.q}</span>
        <ChevronDown size={20} className={`shrink-0 text-[var(--accent-ink)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            <p className="px-5 pb-5 text-ink-soft">{faq.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
