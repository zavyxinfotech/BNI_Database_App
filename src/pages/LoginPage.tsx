import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff, Lock, Phone } from 'lucide-react';
import securityShieldImg from '../assets/security-shield.png';
import { BrandMark } from '../components/layout/BrandMark';
import { Footer } from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

export function LoginPage() {
  const { session, profile, signIn } = useAuth();
  const navigate = useNavigate();

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session && profile) {
    if (profile.must_change_password) {
      return <Navigate to="/change-password" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = mobile.trim();
    const digits = trimmed.replace(/\D/g, '');
    if (!trimmed || trimmed.includes('@') || digits.length < 8 || digits.length > 15) {
      setError('Please enter a valid registered mobile number (8–15 digits).');
      return;
    }

    setSubmitting(true);
    const res = await signIn(digits, password);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] overflow-x-hidden">
      {/* Top BNI Burgundy Header */}
      <header className="bg-[#7D1928] text-white px-4 py-3.5 border-b border-[#63121E] relative z-20">
        <div className="max-w-5xl mx-auto flex items-center justify-center">
          <BrandMark />
        </div>
      </header>

      {/* Tiled Geometric Stage */}
      <main className="login-tiled-stage relative flex-1 flex items-center justify-center px-4 py-6 sm:py-10 overflow-hidden">
        {/* Subtle Decorative Purple / Pink Ambient Accents */}
        <div
          aria-hidden="true"
          className="login-glow-orb pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full bg-[#C084FC]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="login-glow-orb pointer-events-none absolute -bottom-24 right-4 h-80 w-80 rounded-full bg-[#F472B6]/20 blur-3xl"
        />

        <div className="relative z-10 max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Security Shield Illustration (top on mobile, right on desktop) */}
          <div className="order-1 lg:order-2 lg:col-span-6 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-full max-w-[220px] sm:max-w-[280px] lg:max-w-[420px]">
              <div
                aria-hidden="true"
                className="login-glow-orb absolute inset-6 rounded-full bg-gradient-to-tr from-[#A855F7]/25 via-[#EC4899]/20 to-transparent blur-2xl"
              />
              <img
                src={securityShieldImg}
                alt="Secure member authentication shield"
                loading="eager"
                decoding="async"
                className="login-shield-float relative w-full h-auto max-h-[190px] sm:max-h-[240px] lg:max-h-[410px] object-contain drop-shadow-[0_18px_28px_rgba(67,38,94,0.18)] select-none"
              />
            </div>
          </div>

          {/* Glass-like Login Card (bottom on mobile, left on desktop) */}
          <div className="order-2 lg:order-1 lg:col-span-6 flex justify-center lg:justify-start">
            <div className="login-glass-card w-full max-w-[420px] rounded-2xl border border-white/85 p-5 sm:p-8">
              <div className="mb-5 sm:mb-6">
                <h1 className="text-xl sm:text-2xl font-bold text-[#1F1A17] tracking-tight">
                  Member Sign In
                </h1>
                <p className="text-sm text-[#5E554F] mt-1">
                  Sign in with your registered mobile number and password.
                </p>
              </div>

              {!isSupabaseConfigured && (
                <div className="mb-4 rounded-lg border border-[#F5E1B8] bg-[#FDF4E2] p-3 text-xs text-[#8A5A12] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Application configuration is incomplete. Please contact your Admin.</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-[#EAD4D4] bg-[#F7ECEC] px-3.5 py-2.5 text-sm text-[#7D1928]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="mobile"
                    className="block text-sm font-medium text-[#1F1A17] mb-1.5"
                  >
                    Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="h-4 w-4 text-[#6E655F] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="e.g. 7550067707"
                      className="w-full min-h-[44px] rounded-lg border border-[#DCD3C7] bg-white/95 pl-9 pr-3 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9E948B] focus:outline-none focus:border-[#7D1928]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-[#1F1A17] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#6E655F] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[44px] rounded-lg border border-[#DCD3C7] bg-white/95 pl-9 pr-10 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9E948B] focus:outline-none focus:border-[#7D1928]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6E655F] hover:text-[#1F1A17]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-lg bg-[#7D1928] hover:bg-[#641320] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <p className="mt-5 text-xs text-[#6E655F] text-center">
                Need a password reset? Contact your BNI Tycoon Growth Team Admin.
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
