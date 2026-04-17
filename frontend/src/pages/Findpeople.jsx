import React, { useEffect, useState } from 'react';
import { ChevronLeft, MapPin, RefreshCw, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import { useAuth } from '../contexts/authContext';

const profileOptions = [
  'src/Assets/blue.jpeg',
  'src/Assets/brown.jpeg',
  '/src/Assets/pink.jpeg',
  'src/Assets/green.jpeg'
];

const MAX_DISTANCE_IN_METERS = 150;
const REFRESH_INTERVAL_MS = 30000;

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

          setMatches(response.matches || []);
          setMeta(response.meta || null);
          setLastUpdated(new Date());

          if (response.meta?.reason === 'missing_user_interests') {
            setStatusMessage('Add your interests first so we can calculate meaningful nearby matches.');
          } else if ((response.matches || []).length > 0) {
            setStatusMessage('We found nearby people you are likely to vibe with.');
          } else if (response.meta?.reason === 'no_meaningful_matches') {
            setStatusMessage('People may be nearby, but we did not find strong enough shared-interest matches yet.');
          } else {
            setStatusMessage('No strong nearby matches right now. Keep scanning while others join.');
          }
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

    fetchNearbyMatches();

    const intervalId = window.setInterval(() => {
      fetchNearbyMatches({ silent: true });
    }, REFRESH_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [isScanning]);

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
            We use your interests plus live distance to suggest nearby people you can meet in person.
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
                {isScanning ? 'Live matching is active' : 'Ready to scan nearby people'}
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
                onClick={() => fetchNearbyMatches()}
                disabled={isFetching}
                className="rounded-full px-5 py-4 font-semibold bg-stone-200 text-stone-900 hover:bg-stone-300 disabled:opacity-60"
              >
                <RefreshCw size={18} className={isFetching ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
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
                  {person.match.distanceInMeters}m away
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
                <span className="rounded-full bg-stone-100 px-3 py-1 text-stone-700">
                  Distance score: {person.match.proximityScore}%
                </span>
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
                : 'No nearby matches yet. Try again in a few moments or ask another user to open Find My People nearby.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
