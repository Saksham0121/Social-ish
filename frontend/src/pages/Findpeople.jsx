import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, RefreshCw, Share2, UserPlus, Users } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { QRCodeSVG } from 'qrcode.react';
import API_BASE_URL, { apiRequest } from '../lib/api';
import { useAuth } from '../contexts/authContext';
import PageShell from '../components/PageShell';
import blueAvatar from '../Assets/blue.jpeg';
import brownAvatar from '../Assets/brown.jpeg';
import pinkAvatar from '../Assets/pink.jpeg';
import greenAvatar from '../Assets/green.jpeg';

const profileOptions = [blueAvatar, brownAvatar, pinkAvatar, greenAvatar];

const MAX_DISTANCE_IN_METERS = 150;
const REFRESH_INTERVAL_MS = 30000;
const EVENT_STORAGE_KEY = 'socialish_event';

// Remembering the joined event is a per-device convenience; the server is the source of truth.
const readStoredEventCode = () => {
  try {
    return localStorage.getItem(EVENT_STORAGE_KEY);
  } catch {
    return null;
  }
};

const storeEventCode = (code) => {
  try {
    if (code) localStorage.setItem(EVENT_STORAGE_KEY, code);
    else localStorage.removeItem(EVENT_STORAGE_KEY);
  } catch {
    // storage unavailable (private mode): the event just won't survive a reload
  }
};

const getInviteLink = (code) => `${window.location.origin}/findpeople?event=${code}`;

const formatInterest = (value) =>
  value
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export default function BluetoothFinderPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [isScanning, setIsScanning] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('Share your location to find people nearby.');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [meta, setMeta] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [event, setEvent] = useState(null);
  const [joinCode, setJoinCode] = useState('');
  const [eventName, setEventName] = useState('');
  const [eventBusy, setEventBusy] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const fetchRef = useRef(null);
  const scanningRef = useRef(false);
  scanningRef.current = isScanning;

  const applyMatchResponse = (response, inEvent) => {
    setMatches(response.matches || []);
    setMeta(response.meta || null);
    setLastUpdated(new Date());

    const reason = response.meta?.reason;
    if (reason === 'missing_user_interests') {
      setStatusMessage('Add your interests first so we can calculate meaningful matches.');
    } else if ((response.matches || []).length > 0) {
      setStatusMessage(inEvent
        ? 'These people are at your event and share your interests.'
        : 'We found nearby people you are likely to vibe with.');
    } else if (reason === 'nobody_nearby') {
      setStatusMessage(inEvent
        ? "You're the first one here. Share the code so others can join."
        : 'Nobody else nearby is scanning right now. We will update the moment someone shows up.');
    } else {
      setStatusMessage('People are here, but we did not find strong enough shared-interest matches yet.');
    }
  };

  const fetchEventMatches = async (code, { silent = false } = {}) => {
    if (!silent) setIsFetching(true);
    setError('');
    try {
      const response = await apiRequest(`/api/events/${code}/matches`);
      applyMatchResponse(response, true);
    } catch (err) {
      setError(err.message || 'Failed to fetch event matches.');
    } finally {
      setIsFetching(false);
    }
  };

  const fetchMatches = (options) =>
    event ? fetchEventMatches(event.code, options) : fetchNearbyMatches(options);
  fetchRef.current = fetchMatches;

  const enterEvent = (joinedEvent) => {
    setEvent(joinedEvent);
    storeEventCode(joinedEvent.code);
    setMatches([]);
    setMeta(null);
    setJoinCode('');
    setIsScanning(true);
  };

  const joinEvent = async (code, { quiet = false } = {}) => {
    setEventBusy(true);
    setError('');
    try {
      const response = await apiRequest('/api/events/join', {
        method: 'POST',
        body: JSON.stringify({ code })
      });
      enterEvent(response.event);
    } catch (err) {
      storeEventCode(null);
      if (!quiet) setError(err.message || 'Could not join that event.');
    } finally {
      setEventBusy(false);
    }
  };

  const startEvent = async () => {
    setEventBusy(true);
    setError('');
    try {
      const response = await apiRequest('/api/events', {
        method: 'POST',
        body: JSON.stringify({ name: eventName })
      });
      setEventName('');
      enterEvent(response.event);
    } catch (err) {
      setError(err.message || 'Could not start an event.');
    } finally {
      setEventBusy(false);
    }
  };

  const leaveEvent = async () => {
    const code = event?.code;
    setEvent(null);
    storeEventCode(null);
    setMatches([]);
    setMeta(null);
    setIsScanning(false);
    setStatusMessage('You left the event. Scan nearby or join another event.');
    if (code) {
      apiRequest('/api/events/leave', { method: 'POST', body: JSON.stringify({ code }) }).catch(() => {});
    }
  };

  const shareInvite = async () => {
    const link = getInviteLink(event.code);
    try {
      if (navigator.share) {
        await navigator.share({ title: `Join ${event.name} on Social-ish`, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setShareNote('Invite link copied.');
    } catch {
      setShareNote(`Share this link: ${link}`);
    }
  };

  // Invite link (?event=CODE) wins over a remembered event; both are re-validated by the server.
  useEffect(() => {
    const linkCode = searchParams.get('event');
    if (linkCode) {
      setSearchParams({}, { replace: true });
      joinEvent(linkCode);
      return;
    }
    const storedCode = readStoredEventCode();
    if (storedCode) joinEvent(storedCode, { quiet: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- run once on page open

  // Live updates: the server pings when someone arrives nearby or joins/leaves our event.
  const [socket, setSocket] = useState(null);
  useEffect(() => {
    if (!currentUser?._id) return undefined;
    const newSocket = io(API_BASE_URL);
    newSocket.on('connect', () => newSocket.emit('registerUser', { userId: currentUser._id }));
    const refetch = () => {
      if (scanningRef.current) fetchRef.current?.({ silent: true });
    };
    newSocket.on('nearbyUpdated', refetch);
    newSocket.on('eventUpdated', refetch);
    setSocket(newSocket);
    return () => newSocket.disconnect();
  }, [currentUser?._id]);

  useEffect(() => {
    if (!socket || !event?.code) return undefined;
    const code = event.code;
    const join = () => socket.emit('joinEvent', { code });
    join();
    socket.on('connect', join); // rejoin the room after a reconnect
    return () => {
      socket.off('connect', join);
      socket.emit('leaveEvent', { code });
    };
  }, [socket, event?.code]);

  const fetchNearbyMatches = async ({ silent = false } = {}) => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      setIsScanning(false);
      return;
    }

    if (!silent) {
      setIsFetching(true);
    }

    setError('');
    setStatusMessage('Getting your location and searching for nearby matches...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;

          await apiRequest('/api/location/broadcast', {
            method: 'POST',
            body: JSON.stringify({
              latitude,
              longitude,
              timestamp: Date.now()
            })
          });

          const response = await apiRequest(
            `/api/users/discover-nearby?latitude=${latitude}&longitude=${longitude}&maxDistance=${MAX_DISTANCE_IN_METERS}`
          );

          applyMatchResponse(response, false);
        } catch (err) {
          console.error('Error fetching nearby matches:', err);
          setError(err.message || 'Failed to fetch nearby matches.');
          setStatusMessage('We could not complete the nearby matching request.');
        } finally {
          setIsFetching(false);
        }
      },
      (geoError) => {
        setIsFetching(false);
        setIsScanning(false);

        if (geoError.code === geoError.PERMISSION_DENIED) {
          setError('Location permission was denied. Enable it to find nearby people.');
          return;
        }

        if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          setError('Your location is currently unavailable.');
          return;
        }

        if (geoError.code === geoError.TIMEOUT) {
          setError('Location request timed out. Please try again.');
          return;
        }

        setError('Unable to read your location.');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 15000
      }
    );
  };

  useEffect(() => {
    if (!isScanning) {
      return undefined;
    }

    fetchRef.current();

    // Still poll as a heartbeat (keeps you listed as active) and as a fallback if a ping is missed.
    const intervalId = window.setInterval(() => {
      fetchRef.current({ silent: true });
    }, REFRESH_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [isScanning, event?.code]);

  const handleToggleScan = () => {
    setError('');

    if (isScanning) {
      setIsScanning(false);
      setMeta(null);
      setStatusMessage('Scanning stopped. Start again when you want fresh nearby matches.');
      return;
    }

    setMatches([]);
    setMeta(null);
    setIsScanning(true);
  };

  const sendRequest = async (receiverId) => {
    try {
      await apiRequest('/api/connections/request', {
        method: 'POST',
        body: JSON.stringify({ receiverId })
      });

      setMatches((prev) => prev.filter((person) => person._id !== receiverId));
      setMeta((prev) => prev ? {
        ...prev,
        totalCandidates: Math.max((prev.totalCandidates || 1) - 1, 0)
      } : prev);
      setStatusMessage('Friend request sent. We removed that person from active suggestions.');
    } catch (err) {
      setError(err.message || 'Failed to send request.');
    }
  };

  return (
    <PageShell
      accent="people"
      title="Find My People"
      icon={Users}
      subtitle="Join your gathering's code or scan nearby, and meet people who like what you like."
      width="max-w-5xl"
    >
      <section className="paper-card flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
        <Radar scanning={isScanning} matches={matches} />
        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-ink-faint">
            {event ? `At ${event.name}` : 'Nearby'} · {isScanning ? 'live' : 'paused'}
          </p>
          <h2 className="mt-1 font-darumadrop text-3xl text-ink sm:text-4xl">
            {isScanning ? (matches.length > 0 ? `${matches.length} ${matches.length === 1 ? 'person' : 'people'} to meet` : 'Looking around…') : 'Ready when you are'}
          </h2>
          <p className="mt-2 text-ink-soft" aria-live="polite">{statusMessage}</p>
          {lastUpdated && (
            <p className="mt-1 text-xs text-ink-faint">
              Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
          <div className="mt-5 flex justify-center gap-3 sm:justify-start">
            <button type="button" onClick={handleToggleScan} className={isScanning ? 'btn-soft' : 'btn-primary'}>
              {isScanning ? 'Pause' : event ? 'Resume matching' : 'Start scanning'}
            </button>
            <button type="button" onClick={() => fetchMatches()} disabled={isFetching} aria-label="Refresh matches" className="btn-ghost !px-3">
              <RefreshCw size={18} className={isFetching ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </section>

      <section className="paper-card mt-6 p-6 sm:p-8">
        {event ? (
          <div className="flex flex-col items-center gap-6 md:flex-row">
            <div className="rounded-2xl border border-paper-line bg-white p-3">
              <QRCodeSVG value={getInviteLink(event.code)} size={132} fgColor="#3A220E" />
            </div>
            <div className="flex-1 text-center md:text-left">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-ink-faint">You're at</p>
              <p className="font-darumadrop text-3xl text-ink">{event.name}</p>
              <p className="mt-1 text-ink-soft">Others can scan the QR or type this code:</p>
              <p className="mt-1 font-mono text-4xl font-bold tracking-[0.3em] text-[var(--accent-ink)]">{event.code}</p>
              {shareNote && <p className="mt-2 break-all text-xs text-ink-faint">{shareNote}</p>}
            </div>
            <div className="flex gap-3 md:flex-col">
              <button type="button" onClick={shareInvite} className="btn-primary"><Share2 size={18} /> Share invite</button>
              <button type="button" onClick={leaveEvent} className="btn-ghost">Leave event</button>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="font-darumadrop text-3xl text-ink">At a gathering?</h2>
            <p className="mt-1 text-ink-soft">Join with the event code to match only with people in the same room. No location needed.</p>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (joinCode.trim()) joinEvent(joinCode);
                }}
                className="flex gap-2"
              >
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="EVENT CODE"
                  aria-label="Event code"
                  maxLength={6}
                  autoCapitalize="characters"
                  className="min-w-0 flex-1 rounded-full border border-paper-line bg-paper px-5 py-3 font-mono font-bold uppercase tracking-widest text-ink placeholder:text-ink-faint"
                />
                <button type="submit" disabled={eventBusy || !joinCode.trim()} className="btn-primary">Join</button>
              </form>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  startEvent();
                }}
                className="flex gap-2"
              >
                <input
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="Name it (optional)"
                  aria-label="Event name"
                  maxLength={60}
                  className="min-w-0 flex-1 rounded-full border border-paper-line bg-paper px-5 py-3 font-bold text-ink placeholder:font-semibold placeholder:text-ink-faint"
                />
                <button type="submit" disabled={eventBusy} className="btn-soft">Start event</button>
              </form>
            </div>
          </div>
        )}
      </section>

      <AnimatePresence>
        {error && (
          <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 rounded-2xl bg-red-50 px-5 py-3 text-red-700" role="alert">
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      {meta?.reason === 'missing_user_interests' && (
        <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl bg-[var(--accent-soft)] px-5 py-4 sm:flex-row">
          <p className="text-[var(--accent-ink)]"><strong>Add your interests first</strong> so we can match you with people you'll genuinely click with.</p>
          <button type="button" onClick={() => navigate('/interests')} className="btn-primary shrink-0">Go to interests</button>
        </div>
      )}
      {meta?.reason === 'no_meaningful_matches' && !error && (
        <p className="mt-6 rounded-2xl bg-paper-card/70 px-5 py-4 text-ink-soft">
          People are around, but nobody shares enough with you yet. We only show people with at least one real thing in common.
        </p>
      )}

      {matches.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          <AnimatePresence>
            {matches.map((person, index) => (
              <MatchCard key={person._id} person={person} index={index} onConnect={() => sendRequest(person._id)} />
            ))}
          </AnimatePresence>
        </div>
      )}

      {!isFetching && isScanning && matches.length === 0 && !error && meta?.reason !== 'missing_user_interests' && (
        <p className="mt-8 text-center text-ink-soft">
          {event ? 'No matches at this event yet. This updates by itself as people join.' : 'No matches nearby yet. This updates by itself as people start scanning.'}
        </p>
      )}
    </PageShell>
  );
}

// Matches sit closer to "you" the better the fit.
function Radar({ scanning, matches }) {
  const shown = matches.slice(0, 8);
  return (
    <div className="relative h-48 w-48 shrink-0 sm:h-56 sm:w-56" aria-hidden="true">
      <div className="absolute inset-0 rounded-full bg-[var(--accent-soft)]" />
      {[0.25, 0.5, 0.75].map((inset) => (
        <div key={inset} className="absolute rounded-full border border-[var(--accent)] opacity-40" style={{ inset: `${inset * 50}%` }} />
      ))}
      {scanning && (
        <>
          <div className="radar-sweep absolute inset-0 rounded-full" />
          <span className="absolute inset-0 animate-ping rounded-full border-2 border-[var(--accent)] opacity-30 [animation-duration:2.4s]" />
        </>
      )}
      <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--accent-ink)] text-xs font-extrabold text-paper-card shadow-md">You</span>
      {shown.map((person, index) => {
        const angle = (index / shown.length) * Math.PI * 2 - Math.PI / 2;
        const radius = 22 + (1 - Math.min(person.match.score, 100) / 100) * 22; // % of the radar
        return (
          <motion.span
            key={person._id}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1 + index * 0.08, type: 'spring', stiffness: 300, damping: 18 }}
            className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-paper-card bg-[var(--accent)] text-xs font-extrabold text-paper-card shadow"
            style={{ left: `${50 + Math.cos(angle) * radius}%`, top: `${50 + Math.sin(angle) * radius}%` }}
          >
            {person.name.charAt(0).toUpperCase()}
          </motion.span>
        );
      })}
    </div>
  );
}

function ScoreRing({ score }) {
  const circumference = 2 * Math.PI * 18;
  return (
    <div className="relative h-14 w-14 shrink-0">
      <svg viewBox="0 0 40 40" className="h-full w-full -rotate-90">
        <circle cx="20" cy="20" r="18" fill="none" stroke="#E6D8C3" strokeWidth="3" />
        <motion.circle
          cx="20" cy="20" r="18" fill="none" stroke="var(--accent-ink)" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - score / 100) }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-ink">{score}%</span>
    </div>
  );
}

function MatchCard({ person, index, onConnect }) {
  const shared = Object.values(person.match.sharedInterests).flat().slice(0, 6);
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.06, type: 'spring', stiffness: 240, damping: 26 }}
      className="paper-card p-5 transition-shadow hover:shadow-xl"
    >
      <div className="flex items-center gap-4">
        <img src={profileOptions[person.profilePictureIndex || 0] || profileOptions[0]} alt="" className="h-14 w-14 rounded-full object-cover ring-2 ring-[var(--accent-soft)]" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-extrabold text-ink">{person.name}</h3>
          <p className="flex items-center gap-1 text-sm text-ink-faint">
            <MapPin size={14} />
            {person.match.distanceInMeters != null ? `${person.match.distanceInMeters}m away` : 'At this event'}
          </p>
        </div>
        <ScoreRing score={person.match.score} />
      </div>

      {person.status && <p className="mt-3 text-sm italic text-ink-soft">“{person.status}”</p>}

      {person.match.reasons?.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-2xl bg-paper px-4 py-3 text-sm text-ink-soft">
          {person.match.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      {shared.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {shared.map((interest) => (
            <span key={interest} className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-extrabold text-[var(--accent-ink)]">
              {formatInterest(interest)}
            </span>
          ))}
        </div>
      )}

      <button type="button" onClick={onConnect} className="btn-primary mt-5 w-full">
        <UserPlus size={18} /> Say hi with a friend request
      </button>
    </motion.article>
  );
}
