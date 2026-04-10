import React, { useEffect, useState } from 'react';
import { MessageCircle, Search, UserPlus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/api';

const profileOptions = [
  'src/Assets/blue.jpeg',
  'src/Assets/brown.jpeg',
  '/src/Assets/pink.jpeg',
  'src/Assets/green.jpeg'
];

const FriendsPage = () => {
  const navigate = useNavigate();
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [friendsResponse, requestsResponse] = await Promise.all([
        apiRequest('/api/users/friends'),
        apiRequest('/api/connections/pending')
      ]);
      setFriends(friendsResponse.friends || []);
      setPendingRequests(requestsResponse || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load friends.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const searchUsers = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await apiRequest(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(response.users || []);
    } catch (err) {
      setError(err.message || 'Failed to search users.');
    }
  };

  const sendRequest = async (receiverId) => {
    try {
      await apiRequest('/api/connections/request', {
        method: 'POST',
        body: JSON.stringify({ receiverId })
      });
      setSearchResults((prev) => prev.filter((user) => user._id !== receiverId));
    } catch (err) {
      setError(err.message || 'Failed to send request.');
    }
  };

  const acceptRequest = async (requestId) => {
    await apiRequest('/api/connections/accept', {
      method: 'POST',
      body: JSON.stringify({ requestId })
    });
    await loadData();
  };

  const rejectRequest = async (requestId) => {
    await apiRequest('/api/connections/reject', {
      method: 'POST',
      body: JSON.stringify({ requestId })
    });
    await loadData();
  };

  const removeFriend = async (friendId) => {
    await apiRequest('/api/connections/remove', {
      method: 'POST',
      body: JSON.stringify({ friendId })
    });
    await loadData();
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading friends...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f5efe6] px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-stone-900">Friends</h1>
          <button onClick={() => navigate('/chat')} className="rounded bg-black px-4 py-2 text-white">Open Chat</button>
        </div>

        {error && <div className="mb-4 rounded bg-red-100 p-3 text-red-700">{error}</div>}

        <div className="bg-white rounded-2xl shadow p-5 mb-6">
          <div className="flex gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by name, username, or email"
              className="flex-1 rounded border px-4 py-3"
            />
            <button onClick={searchUsers} className="rounded bg-amber-700 px-4 py-3 text-white">
              <Search size={18} />
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="mt-4 grid gap-3">
              {searchResults.map((user) => (
                <div key={user._id} className="flex items-center justify-between rounded-xl border p-3">
                  <div>
                    <p className="font-semibold">{user.name}</p>
                    <p className="text-sm text-gray-600">@{user.username}</p>
                  </div>
                  <button onClick={() => sendRequest(user._id)} className="rounded bg-black px-3 py-2 text-white">
                    <UserPlus size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl shadow p-5">
            <h2 className="text-xl font-semibold mb-4">Pending Requests</h2>
            <div className="space-y-3">
              {pendingRequests.length === 0 && <p className="text-gray-500">No pending requests.</p>}
              {pendingRequests.map((request) => (
                <div key={request.requestId} className="flex items-center justify-between border rounded-xl p-3">
                  <div>
                    <p className="font-semibold">{request.sender.name}</p>
                    <p className="text-sm text-gray-600">@{request.sender.username}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => acceptRequest(request.requestId)} className="rounded bg-emerald-600 px-3 py-2 text-white">Accept</button>
                    <button onClick={() => rejectRequest(request.requestId)} className="rounded bg-red-600 px-3 py-2 text-white"><X size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl shadow p-5">
            <h2 className="text-xl font-semibold mb-4">Your Friends</h2>
            <div className="space-y-3">
              {friends.length === 0 && <p className="text-gray-500">No friends yet.</p>}
              {friends.map((friend) => (
                <div key={friend._id} className="flex items-center justify-between border rounded-xl p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={profileOptions[friend.profilePictureIndex || 0]}
                      alt={friend.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div>
                      <p className="font-semibold">{friend.name}</p>
                      <p className="text-sm text-gray-600">@{friend.username}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => navigate('/chat')} className="rounded bg-black px-3 py-2 text-white">
                      <MessageCircle size={16} />
                    </button>
                    <button onClick={() => removeFriend(friend._id)} className="rounded bg-stone-200 px-3 py-2">
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default FriendsPage;
