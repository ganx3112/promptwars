import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { validateAuthInput } from '../validation';

/**
 * Operator authentication gate backed by Supabase Auth (sign in, sign up, password reset).
 */
export default function Auth() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const validation = validateAuthInput({ email, password, mode });
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: validation.sanitizedEmail,
          password,
        });
        if (signInError) throw signInError;
      } else if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email: validation.sanitizedEmail,
          password,
        });
        if (signUpError) throw signUpError;
        setMessage('Account created! You can now sign in.');
        setMode('login');
      } else if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(validation.sanitizedEmail, {
          redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setMessage('Password reset link sent to your email.');
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <section
        aria-labelledby="auth-heading"
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-8 shadow-2xl"
      >
        <header className="text-center mb-6">
          <h1 id="auth-heading" className="text-2xl font-bold text-cyan-300">
            NavIC-Guard Chennai
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            ISRO DMS &amp; Indian Navy IRNSS Command Access
          </p>
        </header>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="auth-email" className="block text-xs text-slate-300 mb-1">
              Official Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="commander@chennai-dms.in"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <label htmlFor="auth-password" className="block text-xs text-slate-300 mb-1">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-300 bg-red-950/60 border border-red-500/40 p-2.5 rounded">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 p-2.5 rounded">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-lg text-sm transition disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            {loading
              ? 'Processing...'
              : mode === 'login'
                ? 'Sign In to Command Center'
                : mode === 'signup'
                  ? 'Create Operator Account'
                  : 'Send Password Reset Link'}
          </button>
        </form>

        <nav aria-label="Authentication options" className="mt-5 flex flex-col gap-2 text-center text-xs text-slate-300">
          {mode === 'login' && (
            <>
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-cyan-300 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 rounded"
              >
                Forgot Password?
              </button>
              <p>
                New operator?{' '}
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="text-cyan-300 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 rounded"
                >
                  Create Account
                </button>
              </p>
            </>
          )}
          {mode !== 'login' && (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="text-cyan-300 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 rounded"
            >
              Back to Sign In
            </button>
          )}
        </nav>
      </section>
    </main>
  );
}
