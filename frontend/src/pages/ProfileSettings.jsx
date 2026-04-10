import React, { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/authContext';

const profileOptions = [
  'src/Assets/blue.jpeg',
  'src/Assets/brown.jpeg',
  '/src/Assets/pink.jpeg',
  'src/Assets/green.jpeg'
];

const ProfilePage = () => {
  const { currentUser, updateUser, logout } = useAuth();
  const [formData, setFormData] = useState({
    name: currentUser?.name || '',
    username: currentUser?.username || '',
    email: currentUser?.email || '',
    dob: currentUser?.dob || '',
    gender: currentUser?.gender || '',
    phoneNo: currentUser?.phoneNo || '',
    status: currentUser?.status || "Hey there! I'm using Social-ish",
    profilePictureIndex: currentUser?.profilePictureIndex || 0
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const selectedProfile = useMemo(
    () => profileOptions[formData.profilePictureIndex] || profileOptions[0],
    [formData.profilePictureIndex]
  );

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setMessage('');

    try {
      await updateUser(formData);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-30"
        style={{ backgroundImage: "url('src/Assets/bgSocialish.png')" }}
      />

      <div className="absolute top-4 left-4 z-50">
        <Link to="/" className="flex items-center text-amber-700 hover:text-amber-900">
          <ArrowLeft className="mr-1" size={24} />
        </Link>
      </div>

      <div className="container mx-auto px-4 pt-12 pb-6 relative z-10">
        <div className="bg-[#E2D6C3] rounded-lg shadow-md overflow-hidden max-w-4xl mx-auto p-6">
          <div className="flex flex-col items-center">
            <div className="w-24 h-24 rounded-full overflow-hidden">
              <img src={selectedProfile} alt="Profile" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-2xl font-bold mt-3 text-gray-800">{formData.name}</h1>
            <p className="text-sm text-gray-600">@{formData.username}</p>
          </div>

          {message && <div className="mt-4 rounded bg-emerald-100 p-3 text-emerald-800">{message}</div>}
          {error && <div className="mt-4 rounded bg-red-100 p-3 text-red-700">{error}</div>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <label className="text-sm font-medium text-gray-700">
              Full Name
              <input value={formData.name} onChange={(e) => handleChange('name', e.target.value)} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Username
              <input value={formData.username} onChange={(e) => handleChange('username', e.target.value)} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Email
              <input value={formData.email} onChange={(e) => handleChange('email', e.target.value)} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Date of Birth
              <input value={formData.dob} onChange={(e) => handleChange('dob', e.target.value)} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Gender
              <input value={formData.gender} onChange={(e) => handleChange('gender', e.target.value)} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Phone Number
              <input value={formData.phoneNo} onChange={(e) => handleChange('phoneNo', e.target.value)} className="mt-1 w-full rounded border p-2" />
            </label>
          </div>

          <label className="block text-sm font-medium text-gray-700 mt-4">
            Status
            <textarea value={formData.status} onChange={(e) => handleChange('status', e.target.value)} className="mt-1 w-full rounded border p-2 min-h-24" />
          </label>

          <div className="mt-4">
            <p className="text-sm font-medium text-gray-700 mb-2">Profile Picture</p>
            <div className="flex gap-3">
              {profileOptions.map((option, index) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleChange('profilePictureIndex', index)}
                  className={`w-14 h-14 rounded-full overflow-hidden border-2 ${formData.profilePictureIndex === index ? 'border-amber-700' : 'border-transparent'}`}
                >
                  <img src={option} alt={`Profile option ${index + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={handleSave} disabled={saving} className="rounded bg-black px-5 py-2 text-white font-semibold hover:bg-gray-900">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button onClick={logout} className="rounded border border-gray-700 px-5 py-2 font-semibold text-gray-800 hover:bg-gray-100">
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
