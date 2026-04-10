import React, { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/api';

const profileOptions = [
  'src/Assets/blue.jpeg',
  'src/Assets/brown.jpeg',
  '/src/Assets/pink.jpeg',
  'src/Assets/green.jpeg'
];

export default function BluetoothFinderPage() {
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);
  const [nearbyPeople, setNearbyPeople] = useState([]);
  const [error, setError] = useState('');

  const fetchNearbyUsers = async () => {
    try {
      const response = await apiRequest('/api/users/discover');
      const users = (response.users || []).map((user) => ({
        ...user,
        matchPercentage: Math.floor(Math.random() * 50) + 40,
        distance: Math.floor(Math.random() * 30) + 5
      }));
      setNearbyPeople(users);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to discover users.');
    }
  };

  useEffect(() => {
    if (isScanning) {
      fetchNearbyUsers();
    } else {
      setNearbyPeople([]);
    }
  }, [isScanning]);

  const sendRequest = async (receiverId) => {
    try {
      await apiRequest('/api/connections/request', {
        method: 'POST',
        body: JSON.stringify({ receiverId })
      });
      setNearbyPeople((prev) => prev.filter((person) => person._id !== receiverId));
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

      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-stone-900">Find People</h1>
          <p className="text-stone-600 mt-2">This now pulls discoverable users from MongoDB instead of Firebase.</p>
        </div>

        <div className="flex justify-center mb-8">
          <button
            onClick={() => setIsScanning((prev) => !prev)}
            className={`rounded-full px-8 py-4 font-semibold text-white ${isScanning ? 'bg-red-500' : 'bg-black'}`}
          >
            {isScanning ? 'Stop Scanning' : 'Start Scanning'}
          </button>
        </div>

        {error && <div className="mb-4 rounded bg-red-100 p-3 text-red-700">{error}</div>}

        <div className="grid md:grid-cols-2 gap-5">
          {nearbyPeople.map((person) => (
            <div key={person._id} className="rounded-2xl bg-white p-5 shadow">
              <div className="flex items-center gap-4">
                <img
                  src={profileOptions[person.profilePictureIndex || 0]}
                  alt={person.name}
                  className="w-16 h-16 rounded-full object-cover"
                />
                <div>
                  <h2 className="text-xl font-semibold">{person.name}</h2>
                  <p className="text-sm text-gray-600">@{person.username}</p>
                </div>
              </div>
              <div className="mt-4 flex justify-between text-sm text-gray-600">
                <span>{person.matchPercentage}% match</span>
                <span>{person.distance}m away</span>
              </div>
              <p className="mt-3 text-sm text-gray-700">{person.status || 'Open to meeting new people.'}</p>
              <button onClick={() => sendRequest(person._id)} className="mt-4 w-full rounded-xl bg-black px-4 py-3 text-white">
                Send Friend Request
              </button>
            </div>
          ))}
        </div>

        {isScanning && nearbyPeople.length === 0 && !error && (
          <p className="text-center text-stone-600">No new people found right now.</p>
        )}
      </div>
    </div>
  );
}
