import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Check, Clapperboard, Gem, Heart, MessagesSquare, Music, Palette, Tv } from 'lucide-react';
import PageShell from '../components/PageShell';
import { apiRequest } from '../lib/api';

const createEmptyInterests = () => ({
  hobbies: [],
  books: [],
  content: [],
  communicationStyle: [],
  friendQualities: [],
  music: [],
  movies: []
});

const normalizeInterests = (input = {}) => {
  const base = createEmptyInterests();

  for (const category of Object.keys(base)) {
    const values = Array.isArray(input[category]) ? input[category] : [];
    base[category] = [...new Set(
      values
        .filter((value) => typeof value === 'string')
        .map((value) => value.trim().toLowerCase().replace(/\s+/g, ' '))
        .filter(Boolean)
    )];
  }

  return base;
};

const interestSections = [
  { category: 'hobbies', icon: Palette, title: 'What do you love doing?', options: ['traveling', 'reading', 'art', 'music & singing', 'fitness & sports', 'dancing'] },
  { category: 'books', icon: BookOpen, title: 'What kind of books pull you in?', options: ['fiction', 'mystery', 'romance', 'scifi', 'motivational', 'nonfiction'] },
  { category: 'content', icon: Tv, title: 'What do you watch or follow most?', options: ['movies & tv shows', 'music & podcasts', 'books & comics', 'content creation', 'gaming & esports', 'theater'] },
  { category: 'communicationStyle', icon: MessagesSquare, title: 'How do you like to talk?', options: ['in-person communication', 'texting', 'voice notes & calls', 'writing (letters)', 'through memes', 'i prefer listening rather than talking'] },
  { category: 'music', icon: Music, title: 'What music feels like you?', options: ['rock', 'pop', 'lo-fi & chill', 'instrumental', 'rap', 'classical'] },
  { category: 'movies', icon: Clapperboard, title: 'What movies do you reach for?', options: ['action', 'mystery & crime', 'sci-fi', 'horror & thriller', 'drama', 'romance'] },
  { category: 'friendQualities', icon: Gem, title: 'What matters most in a friend?', options: ['understanding', 'shared interests', 'loyalty & trust', "honesty, even if it's hard to hear", 'giving me space while still being there', 'encouragement and motivating me to grow'] }
];

const labelFor = (option) => option.charAt(0).toUpperCase() + option.slice(1);

function InterestsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [interests, setInterests] = useState(createEmptyInterests());
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(createEmptyInterests()));
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const fetchInterests = async () => {
      try {
        const data = await apiRequest('/api/interests/me');
        const normalized = normalizeInterests(data?.interests);
        setInterests(normalized);
        setSavedSnapshot(JSON.stringify(normalized));
      } catch (err) {
        console.error('Error fetching interests:', err);
        setError('Unable to load your saved interests right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchInterests();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  const dirty = JSON.stringify(normalizeInterests(interests)) !== savedSnapshot;
  const answered = useMemo(() => interestSections.filter(({ category }) => interests[category].length > 0).length, [interests]);
  const totalPicked = useMemo(() => Object.values(interests).flat().length, [interests]);

  const toggle = (category, option) => {
    setError('');
    setInterests((prev) => ({
      ...prev,
      [category]: prev[category].includes(option)
        ? prev[category].filter((item) => item !== option)
        : [...prev[category], option]
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      const response = await apiRequest('/api/interests/save', {
        method: 'POST',
        body: JSON.stringify({ interests: normalizeInterests(interests) })
      });
      const normalized = normalizeInterests(response.interests);
      setInterests(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
      setToast('Saved. Your matches will use these now.');
    } catch (err) {
      console.error('Error saving interests:', err);
      setError(err.message || 'Failed to save interests.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      accent="interests"
      title="Interests"
      icon={Heart}
      subtitle="Tap everything that sounds like you. The more you pick, the better your matches."
      width="max-w-4xl"
    >
      <div className="paper-card sticky top-3 z-20 flex items-center gap-4 px-5 py-4">
        <div className="flex-1">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-extrabold text-ink">{answered} of {interestSections.length} answered</span>
            <span className="text-ink-faint">{totalPicked} picked</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-line">
            <motion.div
              className="h-full rounded-full bg-[var(--accent-ink)]"
              animate={{ width: `${(answered / interestSections.length) * 100}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            />
          </div>
        </div>
        <button type="button" onClick={handleSave} disabled={!dirty || saving || loading} className="btn-primary shrink-0">
          {saving ? 'Saving…' : dirty ? 'Save' : <><Check size={18} /> Saved</>}
        </button>
      </div>

      {error && <p className="mt-6 rounded-2xl bg-red-50 px-5 py-3 text-red-700" role="alert">{error}</p>}

      {loading ? (
        <div className="mt-10 grid gap-5">
          {[0, 1, 2].map((i) => <div key={i} className="paper-card h-36 animate-pulse opacity-60" />)}
        </div>
      ) : (
        <div className="mt-6 grid gap-5">
          {interestSections.map(({ category, icon: Icon, title, options }, index) => {
            const count = interests[category].length;
            return (
              <motion.section
                key={category}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="paper-card p-5 sm:p-6"
                aria-labelledby={`${category}-title`}
              >
                <div className="mb-4 flex items-center gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${count ? 'bg-[var(--accent-ink)] text-paper-card' : 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'}`}>
                    {count ? <Check size={20} /> : <Icon size={20} />}
                  </span>
                  <h2 id={`${category}-title`} className="flex-1 text-lg font-extrabold text-ink sm:text-xl">{title}</h2>
                  {count > 0 && <span className="text-sm font-bold text-[var(--accent-ink)]">{count}</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {options.map((option) => {
                    const on = interests[category].includes(option);
                    return (
                      <motion.button
                        key={option}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(category, option)}
                        whileTap={{ scale: 0.94 }}
                        className="chip text-left"
                      >
                        <AnimatePresence initial={false}>
                          {on && (
                            <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} exit={{ width: 0, opacity: 0 }} className="overflow-hidden">
                              <Check size={16} />
                            </motion.span>
                          )}
                        </AnimatePresence>
                        {labelFor(option)}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.section>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-5 py-2.5 font-bold text-paper-card shadow-xl"
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </PageShell>
  );
}

export default InterestsPage;
