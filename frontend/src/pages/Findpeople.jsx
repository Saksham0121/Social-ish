import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, MapPin, RefreshCw, Share2, Users } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { QRCodeSVG } from 'qrcode.react';
import API_BASE_URL, { apiRequest } from '../lib/api';
import { useAuth } from '../contexts/authContext';

const profileOptions = [
  'src/Assets/blue.jpeg',
  'src/Assets/brown.jpeg',
  '/src/Assets/pink.jpeg',
  'src/Assets/green.jpeg'
];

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
    <div className="min-h-screen bg-[#f4ead9] px-6 py-8">
      <button onClick={() => navigate('/')} className="mb-6 flex items-center text-stone-800 hover:text-amber-800">
        <ChevronLeft size={28} className="mr-1" />
        Back
      </button>

      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-stone-900">Find My People</h1>
          <p className="text-stone-600 mt-2">
            Join your gathering's event code, or scan nearby, and we'll suggest people who share your interests.
          </p>
          {currentUser?.name && (
            <p className="text-sm text-stone-500 mt-2">
              Searching as {currentUser.name}
            </p>
          )}
        </div>

        <div className="rounded-3xl bg-white shadow-lg p-6 mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-lg font-semibold text-stone-900">
                {isScanning
                  ? (event ? `Live matching at ${event.name}` : 'Live matching is active')
                  : (event ? `Paused at ${event.name}` : 'Ready to scan nearby people')}
              </p>
              <p className="text-sm text-stone-600 mt-1">{statusMessage}</p>
              {lastUpdated && (
                <p className="text-xs text-stone-500 mt-2">
                  Last updated at {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleToggleScan}
                className={`rounded-full px-8 py-4 font-semibold text-white ${isScanning ? 'bg-red-500' : 'bg-black'}`}
              >
                {isScanning ? 'Stop Scanning' : 'Start Scanning'}
              </button>

              <button
                onClick={() => fetchMatches()}
                aria-label="Refresh matches"
                disabled={isFetching}
                className="rounded-full px-5 py-4 font-semibold bg-stone-200 text-stone-900 hover:bg-stone-300 disabled:opacity-60"
              >
                <RefreshCw size={18} className={isFetching ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white shadow-lg p-6 mb-8">
          {event ? (
            <div className="flex flex-col md:flex-row md:items-center gap-6">
              <div className="self-center rounded-2xl bg-white p-3 border border-stone-200">
                <QRCodeSVG value={getInviteLink(event.code)} size={140} fgColor="#3A220E" />
              </div>
              <div className="flex-1 text-center md:text-left">
                <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">You're at</p>
                <p className="text-2xl font-bold text-stone-900">{event.name}</p>
                <p className="mt-2 text-stone-600">Others can scan the QR or enter this code:</p>
                <p className="mt-1 font-mono text-4xl font-bold tracking-[0.3em] text-amber-900">{event.code}</p>
                {shareNote && <p className="mt-2 text-xs text-stone-500 break-all">{shareNote}</p>}
              </div>
              <div className="flex md:flex-col gap-3 justify-center">
                <button
                  onClick={shareInvite}
                  className="flex items-center justify-center gap-2 rounded-full bg-black px-6 py-3 font-semibold text-white hover:bg-stone-900"
                >
                  <Share2 size={18} />
                  Share invite
                </button>
                <button
                  onClick={leaveEvent}
                  className="rounded-full bg-stone-200 px-6 py-3 font-semibold text-stone-900 hover:bg-stone-300"
                >
                  Leave event
                </button>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-lg font-semibold text-stone-900">At a gathering?</p>
              <p className="text-sm text-stone-600 mt-1">
                Join with the event code to match only with people in the same room. No location needed.
              </p>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (joinCode.trim()) joinEvent(joinCode);
                  }}
                  className="flex gap-3"
                >
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Event code"
                    aria-label="Event code"
                    maxLength={6}
                    autoCapitalize="characters"
                    className="min-w-0 flex-1 rounded-xl border border-stone-300 px-4 py-3 font-mono tracking-widest uppercase"
                  />
                  <button
                    type="submit"
                    disabled={eventBusy || !joinCode.trim()}
                    className="rounded-xl bg-black px-5 py-3 font-semibold text-white hover:bg-stone-900 disabled:opacity-60"
                  >
                    Join
                  </button>
                </form>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    startEvent();
                  }}
                  className="flex gap-3"
                >
                  <input
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="Name it (optional)"
                    aria-label="Event name"
                    maxLength={60}
                    className="min-w-0 flex-1 rounded-xl border border-stone-300 px-4 py-3"
                  />
                  <button
                    type="submit"
                    disabled={eventBusy}
                    className="rounded-xl bg-amber-800 px-5 py-3 font-semibold text-white hover:bg-amber-900 disabled:opacity-60"
                  >
                    Start event
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {error && <div className="mb-4 rounded bg-red-100 p-3 text-red-700">{error}</div>}
        {meta?.reason === 'missing_user_interests' && (
          <div className="mb-4 rounded bg-amber-100 p-4 text-amber-900">
            <p className="font-semibold">Add your interests first</p>
            <p className="text-sm mt-1">We need your interests to match you with nearby people you will genuinely connect with.</p>
            <button
              onClick={() => navigate('/interests')}
              className="mt-3 rounded-lg bg-amber-900 px-4 py-2 text-white"
            >
              Go To Interests
            </button>
          </div>
        )}
        {meta?.reason === 'no_meaningful_matches' && !error && (
          <div className="mb-4 rounded bg-stone-100 p-4 text-stone-700">
            <p className="font-semibold">No strong nearby matches yet</p>
            <p className="text-sm mt-1">
              We filtered out weak suggestions so you only see people with at least one real shared interest.
            </p>
          </div>
        )}

        {isFetching && matches.length === 0 && (
          <div className="rounded-3xl bg-white p-8 text-center shadow">
            <p className="text-stone-700">Finding nearby people and calculating compatibility...</p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-5">
          {matches.map((person) => (
            <div key={person._id} className="rounded-2xl bg-white p-5 shadow">
              <div className="flex items-center gap-4">
                <img
                  src={profileOptions[person.profilePictureIndex || 0]}
                  alt={person.name}
                  className="w-16 h-16 rounded-full object-cover"
                />
                <div className="flex-1">
                  <h2 className="text-xl font-semibold">{person.name}</h2>
                  <p className="text-sm text-gray-600">@{person.username}</p>
                </div>
                <div className="rounded-full bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">
                  {person.match.score}% match
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
                <span className="flex items-center gap-2">
                  <MapPin size={16} />
                  {person.match.distanceInMeters != null ? `${person.match.distanceInMeters}m away` : 'At this event'}
                </span>
                <span className="flex items-center gap-2">
                  <Users size={16} />
                  {person.match.compatibilityTier}
                </span>
              </div>

              <div className="mt-3 flex gap-2 text-xs">
                <span className="rounded-full bg-stone-100 px-3 py-1 text-stone-700">
                  Interest score: {person.match.interestScore}%
                </span>
                {person.match.distanceInMeters != null && (
                  <span className="rounded-full bg-stone-100 px-3 py-1 text-stone-700">
                    Distance score: {person.match.proximityScore}%
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm text-gray-700">
                {person.status || 'Open to meeting new people nearby.'}
              </p>

              {person.match.reasons?.length > 0 && (
                <div className="mt-4 rounded-xl bg-stone-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">Why you match</p>
                  <div className="space-y-1">
                    {person.match.reasons.map((reason) => (
                      <p key={reason} className="text-sm text-stone-700">{reason}</p>
                    ))}
                  </div>
                </div>
              )}

              {person.match.totalSharedCount > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">Shared interests</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.values(person.match.sharedInterests)
                      .flat()
                      .slice(0, 6)
                      .map((interest) => (
                        <span key={`${person._id}-${interest}`} className="rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-900">
                          {formatInterest(interest)}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => sendRequest(person._id)}
                className="mt-4 w-full rounded-xl bg-black px-4 py-3 text-white hover:bg-stone-900"
              >
                Send Friend Request
              </button>
            </div>
          ))}
        </div>

        {!isFetching && isScanning && matches.length === 0 && !error && (
          <div className="rounded-3xl bg-white p-8 text-center shadow">
            <p className="text-stone-700">
              {meta?.reason === 'missing_user_interests'
                ? 'Add your interests before scanning so we can find meaningful nearby people.'
                : event
                  ? 'No matches at this event yet. This updates live as people join.'
                  : 'No nearby matches yet. This updates live as people nearby start scanning.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
