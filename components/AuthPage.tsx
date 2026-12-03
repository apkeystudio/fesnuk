'use client';

import React, { useState } from 'react';
import { WorldConnectMap } from './Icons';

interface AuthPageProps {
  onLogin: (
    identifier: string,
    password: string,
    keepLoggedIn: boolean
  ) => Promise<string | null>;
  onSignUp: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    birthMonth: string;
    birthDay: string;
    birthYear: string;
    gender: 'male' | 'female';
  }) => Promise<string | null>;
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const YEARS = Array.from({ length: 85 }, (_, i) => 2020 - i);

export default function AuthPage({
  onLogin,
  onSignUp,
}: AuthPageProps) {
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [reEmail, setReEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [gender, setGender] = useState<'female' | 'male' | ''>('');
  const [signupError, setSignupError] = useState<string | null>(null);
  const [isSigningUp, setIsSigningUp] = useState(false);

  const [showBirthdayWhy, setShowBirthdayWhy] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Please enter your email/phone and password.');
      return;
    }
    setIsLoggingIn(true);
    const err = await onLogin(loginEmail.trim(), loginPassword, keepLoggedIn);
    setIsLoggingIn(false);
    if (err) {
      setLoginError(err);
    }
  };

  const handleDemoLogin = async () => {
    setLoginError(null);
    setIsLoggingIn(true);
    const err = await onLogin('ayaz@fesnuk.com', 'password123', true);
    setIsLoggingIn(false);
    if (err) {
      setLoginError(err);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);

    if (!firstName.trim() || !lastName.trim()) {
      setSignupError('Please enter your first and last name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setSignupError('Please enter a valid email address.');
      return;
    }
    if (email.trim().toLowerCase() !== reEmail.trim().toLowerCase()) {
      setSignupError('Your email addresses do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setSignupError('Please enter a password with at least 6 characters.');
      return;
    }
    if (!birthMonth || !birthDay || !birthYear) {
      setSignupError('Please select your complete birthday.');
      return;
    }
    if (!gender) {
      setSignupError('Please select a gender.');
      return;
    }

    setIsSigningUp(true);
    const err = await onSignUp({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password: newPassword,
      birthMonth,
      birthDay,
      birthYear,
      gender,
    });
    setIsSigningUp(false);
    if (err) {
      setSignupError(err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white font-sans text-[#1d2129]">
      {/* Classic Facebook Blue Top Header */}
      <header
        className="w-full border-b border-[#133783]"
        style={{
          background: 'linear-gradient(to bottom, #4e69a2 0%, #3b5998 100%)',
        }}
      >
        <div className="max-w-[980px] mx-auto px-4 py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center pt-1">
            <img
              src="/logo/logo.png"
              alt="fesnuk"
              className="h-[36px] w-auto brightness-0 invert select-none"
            />
          </div>

          {/* Inline Login Form */}
          <form onSubmit={handleLoginSubmit} className="flex flex-wrap items-start gap-3">
            <div className="flex flex-col">
              <label htmlFor="login-email" className="text-[12px] text-white mb-1 leading-none">
                Email or Phone
              </label>
              <input
                id="login-email"
                type="text"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-[150px] h-[23px] px-1.5 text-[12px] bg-white text-[#1d2129] border border-[#1d2a5b] focus:outline-none"
              />
              <label className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-[#9cb4d8] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={keepLoggedIn}
                  onChange={(e) => setKeepLoggedIn(e.target.checked)}
                  className="w-3 h-3 accent-[#4267b2]"
                />
                Keep me logged in
              </label>
            </div>

            <div className="flex flex-col">
              <label htmlFor="login-password" className="text-[12px] text-white mb-1 leading-none">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-[150px] h-[23px] px-1.5 text-[12px] bg-white text-[#1d2129] border border-[#1d2a5b] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="mt-1 text-left text-[11px] text-[#9cb4d8] hover:underline cursor-pointer"
              >
                Forgot your password?
              </button>
            </div>

            <div className="pt-[16px]">
              <button
                type="submit"
                disabled={isLoggingIn}
                className="h-[23px] px-2.5 text-[12px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] disabled:opacity-60 border border-[#29487d] rounded-[2px] shadow-xs cursor-pointer"
              >
                {isLoggingIn ? '...' : 'Log In'}
              </button>
            </div>
          </form>
        </div>
        {loginError && (
          <div className="bg-[#ffebe8] border-t border-[#dd3c10] text-[#333] text-[12px] py-1.5 px-4 text-center">
            {loginError}
          </div>
        )}
      </header>

      {/* Main Gradient Body */}
      <main
        className="flex-1 w-full"
        style={{
          background: 'linear-gradient(to bottom, #ffffff 0%, #d3d8e8 100%)',
        }}
      >
        <div className="max-w-[980px] mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-[1fr_400px] gap-8 items-start">
          {/* Left Column: Tagline + Classic World Map */}
          <div className="pt-2">
            <h1 className="text-[20px] leading-[29px] font-bold text-[#0e385f] max-w-[450px]">
              Fesnuk helps you connect and share with the people in your life.
            </h1>

            <div className="mt-5">
              <WorldConnectMap className="w-full max-w-[537px]" />
            </div>

            {/* Database Demo Account Access */}
            <div className="mt-6 max-w-[470px] rounded-[4px] border border-[#bdc7d8] bg-white/85 p-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[13px] font-bold text-[#3b5998]">
                    Demo Account (Database)
                  </p>
                  <p className="text-[11px] text-[#4b4f56]">
                    Email: <span className="font-semibold">ayaz@fesnuk.com</span> · Password:{' '}
                    <span className="font-semibold">password123</span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isLoggingIn}
                  onClick={handleDemoLogin}
                  className="px-3 py-1.5 text-[12px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] disabled:opacity-60 rounded-[3px] border border-[#29487d] cursor-pointer"
                >
                  {isLoggingIn ? 'Signing in...' : 'Log In Demo →'}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Classic Sign Up Form */}
          <div>
            <h2 className="text-[36px] font-bold text-[#333333] leading-[42px] tracking-tight">
              Sign Up
            </h2>
            <p className="text-[19px] text-[#1d2129] mt-1 mb-4">
              It&apos;s free and always will be.
            </p>

            {signupError && (
              <div className="mb-3 rounded-[3px] border border-[#dd3c10] bg-[#ffebe8] px-3 py-2 text-[12px] text-[#333333]">
                {signupError}
              </div>
            )}

            <form onSubmit={handleSignUpSubmit} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-2.5 py-2 text-[18px] bg-white border border-[#bdc7d8] rounded-[5px] placeholder-[#999] focus:outline-none focus:border-[#4267b2]"
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-2.5 py-2 text-[18px] bg-white border border-[#bdc7d8] rounded-[5px] placeholder-[#999] focus:outline-none focus:border-[#4267b2]"
                />
              </div>

              <input
                type="email"
                placeholder="Your Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-2.5 py-2 text-[18px] bg-white border border-[#bdc7d8] rounded-[5px] placeholder-[#999] focus:outline-none focus:border-[#4267b2]"
              />

              <input
                type="email"
                placeholder="Re-enter Email"
                value={reEmail}
                onChange={(e) => setReEmail(e.target.value)}
                className="w-full px-2.5 py-2 text-[18px] bg-white border border-[#bdc7d8] rounded-[5px] placeholder-[#999] focus:outline-none focus:border-[#4267b2]"
              />

              <input
                type="tel"
                placeholder="Mobile Number (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-2.5 py-2 text-[18px] bg-white border border-[#bdc7d8] rounded-[5px] placeholder-[#999] focus:outline-none focus:border-[#4267b2]"
              />

              <input
                type="password"
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-2.5 py-2 text-[18px] bg-white border border-[#bdc7d8] rounded-[5px] placeholder-[#999] focus:outline-none focus:border-[#4267b2]"
              />

              {/* Birthday */}
              <div className="pt-1">
                <label className="block text-[18px] text-[#1d2129] mb-1">
                  Birthday:
                </label>
                <div className="flex flex-wrap items-center gap-1.5 relative">
                  <select
                    aria-label="Month"
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(e.target.value)}
                    className="h-[30px] px-1.5 text-[13px] bg-white border border-[#bdc7d8] text-[#1d2129]"
                  >
                    <option value="">Month:</option>
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Day"
                    value={birthDay}
                    onChange={(e) => setBirthDay(e.target.value)}
                    className="h-[30px] px-1.5 text-[13px] bg-white border border-[#bdc7d8] text-[#1d2129]"
                  >
                    <option value="">Day:</option>
                    {DAYS.map((d) => (
                      <option key={d} value={String(d)}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Year"
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    className="h-[30px] px-1.5 text-[13px] bg-white border border-[#bdc7d8] text-[#1d2129]"
                  >
                    <option value="">Year:</option>
                    {YEARS.map((y) => (
                      <option key={y} value={String(y)}>
                        {y}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setShowBirthdayWhy((prev) => !prev)}
                    className="ml-1 max-w-[140px] text-left text-[11px] leading-[14px] text-[#365899] hover:underline cursor-pointer"
                  >
                    Why do I need to provide my birthday?
                  </button>

                  {showBirthdayWhy && (
                    <div className="mt-1 w-full rounded-[3px] border border-[#bdc7d8] bg-white p-2 text-[11px] text-[#4b4f56] shadow-sm">
                      Providing your birthday helps make sure you get the right Fesnuk experience for your age and lets friends celebrate your birthday.
                    </div>
                  )}
                </div>
              </div>

              {/* Gender */}
              <div className="pt-1 flex items-center gap-5">
                <label className="inline-flex items-center gap-1.5 text-[18px] text-[#1d2129] cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value="female"
                    checked={gender === 'female'}
                    onChange={() => setGender('female')}
                    className="w-3.5 h-3.5"
                  />
                  Female
                </label>
                <label className="inline-flex items-center gap-1.5 text-[18px] text-[#1d2129] cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value="male"
                    checked={gender === 'male'}
                    onChange={() => setGender('male')}
                    className="w-3.5 h-3.5"
                  />
                  Male
                </label>
              </div>

              {/* Terms */}
              <p className="text-[11px] leading-[15px] text-[#777777] max-w-[316px] pt-0.5">
                By clicking Sign Up, you agree to our{' '}
                <span className="text-[#365899] hover:underline cursor-pointer">Terms</span>{' '}
                and that you have read our{' '}
                <span className="text-[#365899] hover:underline cursor-pointer">
                  Data Use Policy
                </span>
                , including our{' '}
                <span className="text-[#365899] hover:underline cursor-pointer">
                  Cookie Use
                </span>
                .
              </p>

              {/* Green Sign Up Button */}
              <div className="pt-2 pb-1">
                <button
                  type="submit"
                  disabled={isSigningUp}
                  className="min-w-[194px] py-2 px-5 rounded-[5px] text-[19px] font-bold text-white cursor-pointer disabled:opacity-60"
                  style={{
                    background: 'linear-gradient(#67ae55, #578843)',
                    border: '1px solid #3b6e22',
                    boxShadow: 'inset 0 1px 1px #a4e388',
                    textShadow: '0 1px 2px rgba(0,0,0,0.45)',
                  }}
                >
                  {isSigningUp ? 'Signing Up...' : 'Sign Up'}
                </button>
              </div>
            </form>

            <div className="mt-4 pt-3 border-t border-[#a0a9c0]/60 text-[13px] font-bold text-[#666666]">
              <button
                type="button"
                onClick={handleDemoLogin}
                className="text-[#365899] hover:underline cursor-pointer"
              >
                Create a Page
              </button>{' '}
              for a celebrity, band or business.
            </div>
          </div>
        </div>
      </main>

      {/* Classic Footer */}
      <footer className="bg-white py-5 px-4 text-[12px] text-[#737373]">
        <div className="max-w-[980px] mx-auto">
          <div className="flex flex-wrap gap-x-3 gap-y-1 pb-2 border-b border-[#dddfe2] text-[#365899]">
            <span className="text-[#737373] font-semibold">English (US)</span>
            <span className="hover:underline cursor-pointer">Bahasa Indonesia</span>
            <span className="hover:underline cursor-pointer">বাংলা</span>
            <span className="hover:underline cursor-pointer">Español</span>
            <span className="hover:underline cursor-pointer">Português (Brasil)</span>
            <span className="hover:underline cursor-pointer">Français (France)</span>
            <span className="hover:underline cursor-pointer">Deutsch</span>
            <span className="hover:underline cursor-pointer">日本語</span>
          </div>
          <div className="pt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[#365899] text-[11px]">
            <span>Sign Up</span>
            <span>Log In</span>
            <span>Messenger</span>
            <span>Watch</span>
            <span>Groups</span>
            <span>Gaming</span>
            <span>Privacy</span>
            <span>Terms</span>
            <span>Help</span>
          </div>
          <p className="mt-3 text-[11px] text-[#737373]">Fesnuk © 2026</p>
        </div>
      </footer>

      {/* Forgot Password Helper Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] rounded-[4px] bg-white border border-[#dddfe2] shadow-xl overflow-hidden">
            <div className="bg-[#f5f6f7] border-b border-[#dddfe2] px-4 py-3 flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#1d2129]">
                Find Your Account
              </h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-[#606770] hover:text-[#1d2129] font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-4 text-[13px] text-[#1d2129] space-y-2.5">
              <p>Use one of these demo credentials to sign in immediately:</p>
              <div className="rounded-[3px] bg-[#f5f6f7] border border-[#dddfe2] p-2.5 text-[12px] space-y-1">
                <div>
                  <span className="font-bold">Email:</span> ayaz@fesnuk.com
                </div>
                <div>
                  <span className="font-bold">Password:</span> password123
                </div>
              </div>
              <p className="text-[12px] text-[#606770]">
                Or create your own account using the Sign Up form!
              </p>
            </div>
            <div className="bg-[#f5f6f7] border-t border-[#dddfe2] px-4 py-2.5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setLoginEmail('ayaz@fesnuk.com');
                  setLoginPassword('password123');
                  setShowForgotModal(false);
                }}
                className="px-3 py-1 text-[12px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] rounded-[2px] cursor-pointer"
              >
                Fill Demo & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
