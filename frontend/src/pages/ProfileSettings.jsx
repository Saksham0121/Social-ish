import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Heart, Lock, LogOut, UserRound } from 'lucide-react';
import PageShell from '../components/PageShell';
import { useAuth } from '../contexts/authContext';
import { apiRequest } from '../lib/api';
import { AVATARS } from '../data/avatars';

const STATUS_MAX = 120;
const EASE_OUT = [0.23, 1, 0.32, 1];
const BATTERY_LABELS = { low: 'Low battery today', okay: 'Feeling okay today', charged: 'Fully charged today' };

const fromUser = (user) => ({
  name: user?.name || '',
  username: user?.username || '',
  email: user?.email || '',
  dob: user?.dob || '',
  gender: user?.gender || '',
  phoneNo: user?.phoneNo || '',
  status: user?.status || '',
  profilePictureIndex: user?.profilePictureIndex || 0
});

const todaysBattery = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('socialish_battery'));
    return saved?.day === new Date().toISOString().slice(0, 10) ? BATTERY_LABELS[saved.level] : null;
  } catch {
    return null;
  }
};

export default function ProfilePage() {
  const { currentUser, updateUser, logout } = useAuth();
  const [form, setForm] = useState(() => fromUser(currentUser));
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [answered, setAnswered] = useState(null);
  const dirty = JSON.stringify(form) !== JSON.stringify(fromUser(currentUser));
  const battery = todaysBattery();

  useEffect(() => {
    apiRequest('/api/interests/me')
      .then(({ interests }) => setAnswered(Object.values(interests || {}).filter((list) => list?.length).length))
      .catch(() => setAnswered(null));
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  const set = (field) => (e) => {
    setError('');
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.username.trim()) {
      setError('Your name and username can’t be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateUser({ ...form, name: form.name.trim(), username: form.username.trim() });
      setToast('Saved. Looking good.');
    } catch (err) {
      setError(err.message || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell accent="profile" title="Your Profile" icon={UserRound} subtitle="This is what people see when you match. Share as much or as little as you like." width="max-w-5xl">
      <form onSubmit={save} className="grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_1fr]">
        {/* The name tag you'd stick on at a meetup. It updates as you type. */}
        <div className="lg:sticky lg:top-6">
          <motion.div
            initial={{ opacity: 0, y: 12, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="paper-card relative mx-auto max-w-[22rem] overflow-hidden pb-6 text-center"
          >
            <span className="absolute left-1/2 top-3 h-3 w-10 -translate-x-1/2 rounded-full bg-paper ring-1 ring-paper-line" aria-hidden="true" />
            <div className="bg-[var(--accent-ink)] px-6 pb-3 pt-8 text-paper-card">
              <p className="font-darumadrop text-3xl leading-none">Hello</p>
              <p className="text-xs font-extrabold uppercase tracking-[0.25em] opacity-80">my name is</p>
            </div>
            <motion.img
              key={form.profilePictureIndex}
              src={AVATARS[form.profilePictureIndex] || AVATARS[0]}
              alt=""
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="mx-auto mt-5 h-24 w-24 rounded-full object-cover ring-4 ring-[var(--accent-soft)]"
            />
            <p className="mt-3 break-words px-6 font-darumadrop text-4xl leading-tight text-ink">{form.name || 'Your name'}</p>
            <p className="text-sm font-bold text-ink-faint">@{form.username || 'username'}</p>
            {form.status && (
              <p className="mx-6 mt-4 rounded-2xl bg-[var(--accent-soft)] px-4 py-2 text-sm italic text-ink-soft">“{form.status}”</p>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-2 px-6 text-xs font-extrabold">
              {battery && <span className="rounded-full bg-paper px-3 py-1 text-ink-soft">{battery}</span>}
              <Link to="/interests" className="inline-flex items-center gap-1 rounded-full bg-paper px-3 py-1 text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-soft)]">
                <Heart size={12} /> {answered === null ? 'Your interests' : `${answered} of 7 interests`}
              </Link>
            </div>
          </motion.div>

          <fieldset className="mt-6 text-center">
            <legend className="mx-auto mb-3 text-sm font-extrabold text-ink-soft">Pick your avatar</legend>
            <div className="flex justify-center gap-3">
              {AVATARS.map((src, index) => {
                const on = Number(form.profilePictureIndex) === index;
                return (
                  <button
                    key={src}
                    type="button"
                    aria-label={`Avatar ${index + 1}`}
                    aria-pressed={on}
                    onClick={() => setForm((prev) => ({ ...prev, profilePictureIndex: index }))}
                    className={`h-14 w-14 overflow-hidden rounded-full ring-offset-2 ring-offset-paper transition-[transform,box-shadow] duration-200 ${on ? 'scale-110 ring-4 ring-[var(--accent-ink)]' : 'ring-2 ring-paper-line hover:scale-105'}`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="grid gap-6">
          <section className="paper-card p-6 sm:p-7" aria-labelledby="about-title">
            <h2 id="about-title" className="font-darumadrop text-2xl text-ink">About you</h2>
            <p className="text-sm text-ink-faint">Shown to people you match with.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Name" value={form.name} onChange={set('name')} autoComplete="name" />
              <Field label="Username" value={form.username} onChange={set('username')} autoComplete="username" prefix="@" />
            </div>
            <label className="mt-4 block">
              <span className="flex justify-between text-sm font-extrabold text-ink-soft">
                Status <span className="font-mono font-normal text-ink-faint">{form.status.length}/{STATUS_MAX}</span>
              </span>
              <textarea
                value={form.status}
                onChange={set('status')}
                maxLength={STATUS_MAX}
                rows={2}
                placeholder="e.g. Here for the snacks, staying for the book talk"
                className="paper-input mt-1.5 min-h-[4.5rem] resize-none"
              />
            </label>
          </section>

          <section className="paper-card p-6 sm:p-7" aria-labelledby="private-title">
            <h2 id="private-title" className="flex items-center gap-2 font-darumadrop text-2xl text-ink">
              <Lock size={18} className="text-[var(--accent-ink)]" /> Just for you
            </h2>
            <p className="text-sm text-ink-faint">People you match with never see these.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
              <Field label="Phone" type="tel" value={form.phoneNo} onChange={set('phoneNo')} autoComplete="tel" />
              <Field label="Birthday" type="date" value={form.dob} onChange={set('dob')} />
              <label className="block">
                <span className="text-sm font-extrabold text-ink-soft">Gender</span>
                <select value={form.gender} onChange={set('gender')} className="paper-input mt-1.5">
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="other">Other</option>
                </select>
              </label>
            </div>
          </section>

          {error && <p className="rounded-2xl bg-red-50 px-5 py-3 text-red-700" role="alert">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={logout} className="btn-ghost">
              <LogOut size={18} /> Log out
            </button>
            <button type="submit" disabled={!dirty || saving} className="btn-primary min-w-[9rem]">
              {saving ? 'Saving…' : dirty ? 'Save changes' : <><Check size={18} /> All saved</>}
            </button>
          </div>
        </div>
      </form>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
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

function Field({ label, prefix, ...props }) {
  return (
    <label className="block">
      <span className="text-sm font-extrabold text-ink-soft">{label}</span>
      <span className="relative mt-1.5 block">
        {prefix && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-ink-faint">{prefix}</span>}
        <input {...props} className={`paper-input ${prefix ? 'pl-8' : ''}`} />
      </span>
    </label>
  );
}
