import React, { useEffect, useState } from 'react';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/authContext';
import GoogleSignInButton from '../components/GoogleSignInButton';
import loginleftwalaImg from '../Assets/loginleftwala.png';
import bgSocialishImg from '../Assets/bgSocialish.png';

const SignupForm = () => {
  const navigate = useNavigate();
  const redirectTo = useLocation().state?.from || '/';
  const { signup, loginWithGoogle, currentUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // The single place that leaves this page once signed in. It runs only when the user changes:
  // re-running on every location change looped against the page-exit animation.
  useEffect(() => {
    if (currentUser) {
      navigate(redirectTo, { replace: true });
    }
  }, [currentUser]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signup({ fullName, username, email, password });
    } catch (err) {
      setError(err.message || 'An error occurred during signup.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#E2D6C3] relative overflow-hidden">
      <div
        className="absolute inset-0 z-0 overflow-hidden"
        style={{
          backgroundImage: `url(${bgSocialishImg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="flex flex-1 z-10 justify-center items-center px-4 md:px-8 lg:px-12 m-4">
        <div className="flex flex-col md:flex-row w-full max-w-6xl h-[calc(100vh-120px)] shadow-lg rounded-lg overflow-hidden">
          <div className="w-full md:w-1/2 relative">
            <div
              className="w-full h-full"
              style={{
                backgroundImage: `url(${loginleftwalaImg})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            />
          </div>

          <div className="w-full md:w-1/2 bg-[#E2D6C3] p-6 flex flex-col overflow-y-auto">
            <div className="self-start mb-4">
              <button
                onClick={() => navigate('/')}
                className="flex items-center text-gray-800 font-medium hover:text-gray-600 transition"
              >
                Back To Website
              </button>
            </div>

            <div className="w-full max-w-md py-4 mx-auto flex-1 flex flex-col justify-center">
              <h1 className="text-2xl md:text-3xl font-script mb-2 text-gray-800">Welcome!</h1>
              <p className="mb-4 text-gray-700">Create a JWT-based account for Social-ish.</p>

              {error && <div className="mb-4 p-2 bg-red-100 text-red-700 rounded">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="block text-gray-800 font-bold mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full p-2 bg-[#D5C9B6] rounded border-none focus:outline-none focus:ring-2 focus:ring-gray-400"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="block text-gray-800 font-bold mb-1">Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full p-2 bg-[#D5C9B6] rounded border-none focus:outline-none focus:ring-2 focus:ring-gray-400"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="block text-gray-800 font-bold mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-2 bg-[#D5C9B6] rounded border-none focus:outline-none focus:ring-2 focus:ring-gray-400"
                    required
                  />
                </div>

                <div className="mb-4 relative">
                  <label className="block text-gray-800 font-bold mb-1">Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-2 bg-[#D5C9B6] rounded border-none focus:outline-none focus:ring-2 focus:ring-gray-400 pr-10"
                    required
                  />
                  <button
                    type="button"
                    className="absolute top-9 right-3 text-gray-700 hover:text-black"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full bg-black text-white p-2 rounded font-bold hover:bg-gray-900 transition"
                  disabled={loading}
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>

              {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
                <div className="my-4">
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <div className="h-px flex-1 bg-gray-400" />
                    <span>or</span>
                    <div className="h-px flex-1 bg-gray-400" />
                  </div>
                </div>
              )}

              <GoogleSignInButton
                disabled={loading}
                onCredential={async (credential) => {
                  try {
                    setLoading(true);
                    await loginWithGoogle(credential);
                  } catch (err) {
                    setError(err.message || 'Google signup failed.');
                  } finally {
                    setLoading(false);
                  }
                }}
                onError={(message) => setError(message)}
              />

              <div className="mt-3 text-center">
                <p className="text-gray-700">
                  Already Have An Account ? <Link to="/login" state={{ from: redirectTo }} className="text-black font-bold underline hover:text-gray-700 transition">Login</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupForm;
