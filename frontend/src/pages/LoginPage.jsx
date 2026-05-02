import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/authContext';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { DEMO } from '../lib/api';
import loginleftwalaImg from '../Assets/loginleftwala.png';
import bgSocialishImg from '../Assets/bgSocialish.png';

const LoginPage = () => {
  const navigate = useNavigate();
  const redirectTo = useLocation().state?.from || '/';
  const { login, loginWithGoogle, currentUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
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
      await login({ usernameOrEmail, password });
    } catch (err) {
      setError(err.message || 'Failed to log in.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (credential) => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle(credential);
    } catch (err) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#E2D6C3] relative overflow-hidden">
      <div
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bgSocialishImg})` }}
      />

      <div className="flex flex-1 z-10 justify-center items-center p-4 sm:p-6 md:p-8 lg:p-12 m-2 sm:m-4">
        <div className="flex flex-col md:flex-row w-full max-w-6xl h-auto sm:h-[calc(100vh-120px)] shadow-lg rounded-lg overflow-hidden">
          <div className="hidden sm:block w-full md:w-1/2 relative">
            <div
              className="w-full h-full bg-cover bg-center"
              style={{ backgroundImage: `url(${loginleftwalaImg})` }}
            />
          </div>

          <div className="w-full md:w-1/2 bg-[#E2D6C3] p-4 sm:p-6 flex flex-col overflow-y-auto">
            <div className="self-start mb-4 mt-2 sm:mt-0 sm:translate-y-5 sm:translate-x-5">
              <button
                onClick={() => navigate('/')}
                className="text-base sm:text-lg flex items-center text-gray-800 font-medium hover:text-gray-600 transition"
              >
                Back To Website
              </button>
            </div>

            <div className="w-full max-w-md py-2 sm:py-4 mx-auto flex-1 flex flex-col justify-center">
              <h1 className="text-3xl sm:text-4xl font-sacramento-regular mb-6 sm:mb-10 text-center sm:text-left sm:-translate-y-10 text-gray-800">
                Welcome Back!
              </h1>

              {DEMO && (
                <div className="mb-5 rounded-2xl border border-dashed border-[#B8925A] bg-[#F3E3C4] p-4">
                  <p className="font-bold text-gray-800">This is a demo</p>
                  <p className="text-sm text-gray-700">Any username and password will work, or skip straight in.</p>
                  <button
                    type="button"
                    onClick={() => { setUsernameOrEmail('guest'); login({ usernameOrEmail: 'guest', password: 'demo' }); }}
                    className="mt-3 w-full rounded-xl bg-[#7A5320] p-3 font-bold text-white transition hover:bg-[#654419]"
                  >
                    Continue as guest
                  </button>
                </div>
              )}

              {error && <div className="mb-4 p-2 bg-red-100 text-red-700 rounded">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="username" className="block text-gray-800 font-bold mb-1">Username or Email</label>
                  <input
                    id="username"
                    type="text"
                    value={usernameOrEmail}
                    onChange={(e) => setUsernameOrEmail(e.target.value)}
                    className="w-full p-2 sm:p-3 bg-[#D5C9B6] rounded mb-3 border-none focus:outline-none focus:ring-2 focus:ring-gray-400"
                    required
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="password" className="block text-gray-800 font-bold mb-1">Password</label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full p-2 sm:p-3 bg-[#D5C9B6] mb-4 rounded border-none focus:outline-none focus:ring-2 focus:ring-gray-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/3 text-gray-600 hover:text-gray-800"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-black text-white p-3 sm:p-4 rounded-xl font-bold hover:bg-gray-900 transition"
                  disabled={loading}
                >
                  {loading ? 'Logging in...' : 'Login'}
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
                onCredential={handleGoogleLogin}
                onError={(message) => setError(message)}
              />

              <div className="mt-4 text-center sm:text-left">
                <p className="text-gray-700">
                  <Link to="/forgot-password" className="text-black font-bold underline hover:text-gray-700 transition">
                    Forgot Password?
                  </Link>
                </p>
                <p className="text-gray-700 mt-3">
                  New here? <Link to="/signup" state={{ from: redirectTo }} className="text-black font-bold underline hover:text-gray-700 transition">Create an account</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
