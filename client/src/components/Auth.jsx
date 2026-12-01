import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Auth() {
    const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setMessage('');

        try {
            if (mode === 'login') {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
            } else if (mode === 'signup') {
                const { error } = await supabase.auth.signUp({ email, password });
                if (error) throw error;
                setMessage('Account created! You can now sign in.');
                setMode('login');
            } else if (mode === 'forgot') {
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: window.location.origin,
                });
                if (error) throw error;
                setMessage('Password reset link sent to your email.');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-8 shadow-2xl">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-bold text-cyan-400">NavIC-Guard Chennai</h1>
                    <p className="text-xs text-slate-400 mt-1">
                        ISRO DMS & Indian Navy IRNSS Command Access
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs text-slate-400 mb-1">Official Email</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="commander@chennai-dms.in"
                            className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-cyan-400"
                        />
                    </div>

                    {mode !== 'forgot' && (
                        <div>
                            <label className="block text-xs text-slate-400 mb-1">Password</label>
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-cyan-400"
                            />
                        </div>
                    )}

                    {error && <p className="text-xs text-red-400 bg-red-950/50 p-2 rounded">{error}</p>}
                    {message && <p className="text-xs text-emerald-400 bg-emerald-950/50 p-2 rounded">{message}</p>}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-lg text-sm transition disabled:opacity-50"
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

                <div className="mt-5 flex flex-col gap-2 text-center text-xs text-slate-400">
                    {mode === 'login' && (
                        <>
                            <button onClick={() => setMode('forgot')} className="text-cyan-400 hover:underline">
                                Forgot Password?
                            </button>
                            <p>
                                New operator?{' '}
                                <button onClick={() => setMode('signup')} className="text-cyan-400 hover:underline">
                                    Create Account
                                </button>
                            </p>
                        </>
                    )}
                    {mode !== 'login' && (
                        <button onClick={() => setMode('login')} className="text-cyan-400 hover:underline">
                            Back to Sign In
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}