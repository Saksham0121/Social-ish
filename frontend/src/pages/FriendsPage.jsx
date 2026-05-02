import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, HeartHandshake, MessageCircle, Search, UserPlus, X } from 'lucide-react';
import PageShell from '../components/PageShell';
import { apiRequest } from '../lib/api';
import { AVATARS } from '../data/avatars';

const EASE_OUT = [0.23, 1, 0.32, 1];
const listMotion = {
  layout: true,
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97 },
  transition: { duration: 0.22, ease: EASE_OUT }
};

const post = (path, body) => apiRequest(path, { method: 'POST', body: JSON.stringify(body) });

export default function FriendsPage() {
  const [friends, setFriends] = useState([]);
  const [pending, setPending] = useState([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const load = async () => {
    try {
      const [friendsResponse, requestsResponse] = await Promise.all([
        apiRequest('/api/users/friends'),
        apiRequest('/api/connections/pending')
      ]);
      setFriends(friendsResponse.friends || []);
      setPending(requestsResponse || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load your friends.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  // Every action reloads the lists; failures show a gentle message instead of breaking the page.
  const act = async (fn, done) => {
    try {
      await fn();
      if (done) setToast(done);
      await load();
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again?');
    }
  };

  const search = async (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setResults(null);
      return;
    }
    try {
      const response = await apiRequest(`/api/users/search?q=${encodeURIComponent(query.trim())}`);
      setResults(response.users || []);
    } catch (err) {
      setError(err.message || 'Search failed.');
    }
  };

  const sendRequest = (user) => act(async () => {
    await post('/api/connections/request', { receiverId: user._id });
    setResults((prev) => prev.filter((u) => u._id !== user._id));
  }, `Request sent to ${user.name.split(' ')[0]}`);

  return (
    <PageShell accent="people" title="Friends" icon={HeartHandshake} subtitle="The people you’ve connected with, in one cozy place." width="max-w-4xl">
      <form onSubmit={search} className="relative mx-auto max-w-lg">
        <label htmlFor="friend-search" className="sr-only">Search people</label>
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input
          id="friend-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find someone by name or username"
          className="paper-input !rounded-full !bg-paper-card pl-12 pr-28 shadow-sm"
        />
        <button type="submit" className="btn-primary absolute right-1.5 top-1/2 !min-h-[36px] -translate-y-1/2 !px-4 !py-1.5 text-sm">Search</button>
      </form>

      {error && <p className="mx-auto mt-4 max-w-lg rounded-2xl bg-red-50 px-5 py-3 text-red-700" role="alert">{error}</p>}

      <AnimatePresence>
        {results && (
          <motion.section {...listMotion} className="paper-card mx-auto mt-4 max-w-lg p-4" aria-label="Search results">
            {results.length === 0 && <p className="py-2 text-center text-ink-soft">No one by that name yet.</p>}
            <AnimatePresence initial={false}>
              {results.map((user) => (
                <motion.div key={user._id} {...listMotion} className="min-w-0">
                  <PersonRow person={user}>
                    <button type="button" onClick={() => sendRequest(user)} className="btn-soft !min-h-[40px] !px-3" aria-label={`Send ${user.name} a friend request`}>
                      <UserPlus size={18} /> <span className="hidden sm:inline">Add</span>
                    </button>
                  </PersonRow>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.section>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="mt-10 grid gap-4">
          {[0, 1].map((i) => <div key={i} className="paper-card h-28 animate-pulse opacity-60" />)}
        </div>
      ) : (
        <>
          <AnimatePresence>
            {pending.length > 0 && (
              <motion.section {...listMotion} className="mt-10" aria-labelledby="pending-title">
                <h2 id="pending-title" className="font-darumadrop text-3xl text-ink">Waiting for you</h2>
                <div className="mt-3 grid gap-3">
                  <AnimatePresence initial={false}>
                    {pending.map((request) => (
                      <motion.div key={request.requestId} {...listMotion} className="paper-card min-w-0 border-[var(--accent)] p-4">
                        <PersonRow person={request.sender} note="wants to connect">
                          <button type="button" onClick={() => act(() => post('/api/connections/accept', { requestId: request.requestId }), `You and ${request.sender.name.split(' ')[0]} are friends now`)} className="btn-primary !min-h-[40px] !px-4">
                            <Check size={18} /> Accept
                          </button>
                          <button type="button" onClick={() => act(() => post('/api/connections/reject', { requestId: request.requestId }))} className="btn-ghost !min-h-[40px] !px-3" aria-label={`Decline ${request.sender.name}`}>
                            <X size={18} />
                          </button>
                        </PersonRow>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          <section className="mt-10" aria-labelledby="friends-title">
            <h2 id="friends-title" className="font-darumadrop text-3xl text-ink">Your people <span className="font-sans text-lg font-bold text-ink-faint">{friends.length}</span></h2>
            {friends.length === 0 ? (
              <div className="paper-card mt-3 p-8 text-center">
                <p className="font-darumadrop text-2xl text-ink">No friends yet, and that’s okay</p>
                <p className="mt-1 text-ink-soft">Join your gathering’s code and say hi to someone who likes what you like.</p>
                <Link to="/findpeople" className="btn-primary mt-4">Find my people</Link>
              </div>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <AnimatePresence initial={false}>
                  {friends.map((friend) => (
                    <motion.div key={friend._id} {...listMotion} className="paper-card min-w-0 p-4">
                      <PersonRow person={friend} note={friend.status}>
                        <Link to="/chat" state={{ friendId: friend._id }} className="btn-soft !min-h-[40px] !px-3" aria-label={`Chat with ${friend.name}`}>
                          <MessageCircle size={18} />
                        </Link>
                        <button type="button" onClick={() => act(() => post('/api/connections/remove', { friendId: friend._id }))} className="btn-ghost !min-h-[40px] !px-3 text-sm">
                          Remove
                        </button>
                      </PersonRow>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </section>
        </>
      )}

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

function PersonRow({ person, note, children }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <img src={AVATARS[person.profilePictureIndex || 0] || AVATARS[0]} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[var(--accent-soft)]" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-extrabold text-ink">{person.name}</p>
        <p className="truncate text-sm text-ink-faint">{note ? <span className="italic">{note}</span> : `@${person.username}`}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">{children}</div>
    </div>
  );
}
