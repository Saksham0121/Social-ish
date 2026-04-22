import { useState, useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import bgSocialish from '../Assets/bgSocialish.png';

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
  { category: 'hobbies', title: 'What type of Hobbies do you have?', options: ['traveling', 'reading', 'art', 'music & singing', 'fitness & sports', 'dancing'] },
  { category: 'books', title: 'What Type of books do you enjoy?', options: ['fiction', 'mystery', 'romance', 'scifi', 'motivational', 'nonfiction'] },
  { category: 'content', title: 'What type of content do you consume the most?', options: ['movies & tv shows', 'music & podcasts', 'books & comics', 'content creation', 'gaming & esports', 'theater'] },
  { category: 'communicationStyle', title: "What's your preferred way of communicating?", options: ['in-person communication', 'texting', 'voice notes & calls', 'writing (letters)', 'through memes', 'i prefer listening rather than talking'] },
  { category: 'music', title: 'What type of music do you like?', options: ['rock', 'pop', 'lo-fi & chill', 'instrumental', 'rap', 'classical'] },
  { category: 'movies', title: 'What type of movies do you like?', options: ['action', 'mystery & crime', 'sci-fi', 'horror & thriller', 'drama', 'romance'] },
  { category: 'friendQualities', title: "What's the most important quality in a friend?", options: ['understanding', 'shared interests', 'loyalty & trust', "honesty, even if it's hard to hear", 'giving me space while still being there', 'encouragement and motivating me to grow'] }
];

function InterestsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const [interests, setInterests] = useState(createEmptyInterests());
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchInterests = async () => {
      try {
        setLoading(true);
        const data = await apiRequest('/api/interests/me');
        const normalized = normalizeInterests(data?.interests);
        setInterests(normalized);
        localStorage.setItem('userInterests', JSON.stringify(normalized));
        setIsEditing(false);
      } catch (err) {
        console.error('Error fetching interests:', err);
        setError('Unable to load saved interests right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchInterests();
  }, []);

  const handleCheckboxChange = (category, option) => {
    if (!isEditing) return;

    setError('');
    setMessage('');

    setInterests((prev) => {
      const updated = { ...prev };
      updated[category] = updated[category].includes(option)
        ? updated[category].filter((item) => item !== option)
        : [...updated[category], option];
      return updated;
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      setMessage('');

      const normalized = normalizeInterests(interests);
      const response = await apiRequest('/api/interests/save', {
        method: 'POST',
        body: JSON.stringify({ interests: normalized })
      });

      setInterests(normalizeInterests(response.interests));
      localStorage.setItem('userInterests', JSON.stringify(normalized));
      setIsEditing(false);
      setMessage(response.message || 'Interests saved successfully.');
    } catch (err) {
      console.error('Error saving interests:', err);
      setError(err.message || 'Failed to save interests.');
    } finally {
      setSaving(false);
    }
  };

  const renderCheckbox = (category, option, label) => {
    const isChecked = interests[category].includes(option);
    return (
      <label
        htmlFor={`${category}-${option}`}
        key={`${category}-${option}`}
        className={`flex min-h-[40px] items-center gap-2 rounded-lg px-2 py-1 ${isEditing ? 'cursor-pointer hover:bg-[#D6C4AD]/60' : ''}`}
      >
        <input
          type="checkbox"
          id={`${category}-${option}`}
          checked={isChecked}
          onChange={() => handleCheckboxChange(category, option)}
          disabled={!isEditing}
          className="w-5 h-5 shrink-0 accent-[#8B5A2B] cursor-pointer"
        />
        <span className={`text-sm leading-snug ${!isEditing && isChecked ? 'font-bold' : ''} ${!isEditing && !isChecked ? 'text-gray-400' : ''}`}>
          {label}
        </span>
      </label>
    );
  };

  return (
    <div className="min-h-screen flex justify-center items-center py-16 sm:py-10"
      style={{ backgroundImage: `url(${bgSocialish})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>

      <button
        onClick={() => navigate('/')}
        className="absolute top-3 left-3 sm:top-7 sm:left-8 z-50 flex items-center text-stone-800 hover:text-amber-800 transition-colors px-4 py-2 rounded-full hover:bg-amber-100">
        <ChevronLeft size={32} className="mr-1" />
      </button>

      <div className="w-[92%] md:w-[80%] max-w-6xl bg-[#E2D6C3] rounded-lg p-4 sm:p-6 shadow-md border border-[#B29A86] flex flex-col">
        <h1 className="text-4xl font-slackey text-center text-[#5A3E2B] mb-6">Interests</h1>
        {error && <div className="mb-4 rounded bg-red-100 px-4 py-3 text-sm text-red-700">{error}</div>}
        {message && <div className="mb-4 rounded bg-emerald-100 px-4 py-3 text-sm text-emerald-700">{message}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-6 flex-grow">
          {loading ? (
            <div className="md:col-span-2 flex items-center justify-center text-stone-700">Loading your interests...</div>
          ) : interestSections.map(({ category, title, options }) => (
            <div key={category} className="p-2 sm:p-4">
              <h2 className="text-lg font-sans mb-4 text-[#5A3E2B]">{title}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-1">
                {options.map((option) => renderCheckbox(category, option, option.charAt(0).toUpperCase() + option.slice(1)))}
              </div>
            </div>
          ))}
        </div>

        <div className="sticky bottom-3 flex justify-end mt-3 space-x-2">
          <button
            onClick={handleSave}
            disabled={!isEditing || saving || loading}
            className={`px-6 py-2 text-sm rounded-md ${isEditing && !saving && !loading ? 'bg-[#8B5A2B] hover:bg-[#7A4D25] text-white' : 'bg-[#D6B59E] text-[#8B5A2B] cursor-not-allowed'}`}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={() => {
              setIsEditing(true);
              setError('');
              setMessage('');
            }}
            disabled={isEditing || loading}
            className={`px-6 py-2 text-sm rounded-md ${!isEditing ? 'bg-[#8B5A2B] hover:bg-[#7A4D25] text-white' : 'bg-[#D6B59E] text-[#8B5A2B] cursor-not-allowed'}`}
          >
            Edit
          </button>
        </div>
      </div>
    </div>
  );
}

export default InterestsPage;
