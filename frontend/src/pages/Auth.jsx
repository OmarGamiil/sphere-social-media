import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FiMail, FiLock, FiUser, FiZap } from 'react-icons/fi';

const Auth = () => {
  const { login, register, user, loading } = useContext(AuthContext);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    fullName: ''
  });
  const [authLoading, setAuthLoading] = useState(false);

  // If already authenticated, redirect to home
  useEffect(() => {
    if (!loading && user) {
      navigate('/');
    }
  }, [user, loading, navigate]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validateForm = () => {
    if (isLogin) {
      if (!formData.emailOrUsername || !formData.password) {
        addToast('Please enter your credentials', 'warning');
        return false;
      }
    } else {
      if (!formData.username || !formData.email || !formData.password || !formData.fullName) {
        addToast('All fields are required', 'warning');
        return false;
      }
      if (formData.username.length < 3) {
        addToast('Username must be at least 3 characters', 'warning');
        return false;
      }
      if (formData.password.length < 6) {
        addToast('Password must be at least 6 characters', 'warning');
        return false;
      }
      if (!formData.email.includes('@')) {
        addToast('Please enter a valid email address', 'warning');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setAuthLoading(true);
    if (isLogin) {
      const res = await login(formData.emailOrUsername, formData.password);
      setAuthLoading(false);
      if (res.success) {
        addToast(`Welcome back, ${res.user.fullName}!`, 'success');
        navigate('/');
      } else {
        addToast(res.message, 'error');
      }
    } else {
      const res = await register(
        formData.username,
        formData.email,
        formData.password,
        formData.fullName
      );
      setAuthLoading(false);
      if (res.success) {
        addToast('Account created successfully! Welcome to Sphere.', 'success');
        navigate('/');
      } else {
        addToast(res.message, 'error');
      }
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-darkBg transition-colors duration-200">
      
      {/* Left panel - Decorative cover */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-gradient-to-tr from-brand to-rose-600 p-12 text-white relative overflow-hidden select-none">
        {/* Glow rings decoration */}
        <div className="absolute top-[-20%] left-[-20%] w-[600px] h-[600px] rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-white/5 blur-2xl pointer-events-none" />
        
        {/* Top brand header */}
        <div className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <FiZap className="fill-white animate-pulse text-4xl" />
          <span>Sphere</span>
        </div>

        {/* Hero description */}
        <div className="space-y-4 max-w-lg z-10">
          <h1 className="text-5xl font-extrabold leading-tight">
            Connect in real-time, build your space.
          </h1>
          <p className="text-lg text-white/80 leading-relaxed font-medium">
            Join a modern, interactive ecosystem of developers, designers, and creatives. Share your stories, direct message in real-time, and expand your community hooks.
          </p>
        </div>

        {/* Footer citation */}
        <div className="text-sm text-white/60 font-semibold z-10">
          © {new Date().getFullYear()} Sphere Inc. Production Ready Core.
        </div>
      </div>

      {/* Right panel - Auth form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md space-y-8 bg-white dark:bg-darkBg-card border border-slate-200/50 dark:border-darkBg-border p-8 rounded-3xl shadow-xl transition-all">
          <div className="text-center">
            {/* Mobile-only logo */}
            <div className="lg:hidden flex justify-center mb-6">
              <div className="w-14 h-14 bg-brand text-white rounded-2xl flex items-center justify-center text-3xl font-bold shadow-md shadow-brand/20">
                <FiZap className="fill-white" />
              </div>
            </div>
            
            <h2 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-sm text-slate-400 dark:text-darkBg-textMuted mt-2 font-medium">
              {isLogin ? 'Sign in to access your dashboard feed' : 'Register to get connected to creators'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Full Name (Sign Up only) */}
            {!isLogin && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-darkBg-textMuted uppercase tracking-wider">Full Name</label>
                <div className="relative">
                  <FiUser className="absolute left-3 top-3.5 text-slate-400 text-base" />
                  <input
                    type="text"
                    name="fullName"
                    placeholder="Enter full name"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 dark:bg-darkBg border border-slate-200 dark:border-darkBg-border/80 focus:border-brand rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none text-slate-800 dark:text-slate-100 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Username (Sign Up only) */}
            {!isLogin && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-darkBg-textMuted uppercase tracking-wider">Username</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-400 text-base font-bold">@</span>
                  <input
                    type="text"
                    name="username"
                    placeholder="choose_username"
                    value={formData.username}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 dark:bg-darkBg border border-slate-200 dark:border-darkBg-border/80 focus:border-brand rounded-2xl pl-8 pr-4 py-3 text-sm focus:outline-none text-slate-800 dark:text-slate-100 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Email / Username Input */}
            {isLogin ? (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-darkBg-textMuted uppercase tracking-wider">Email or Username</label>
                <div className="relative">
                  <FiMail className="absolute left-3 top-3.5 text-slate-400 text-base" />
                  <input
                    type="text"
                    name="emailOrUsername"
                    placeholder="Username or email address"
                    value={formData.emailOrUsername || ''}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 dark:bg-darkBg border border-slate-200 dark:border-darkBg-border/80 focus:border-brand rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none text-slate-800 dark:text-slate-100 transition-colors"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-darkBg-textMuted uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <FiMail className="absolute left-3 top-3.5 text-slate-400 text-base" />
                  <input
                    type="email"
                    name="email"
                    placeholder="your.email@domain.com"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 dark:bg-darkBg border border-slate-200 dark:border-darkBg-border/80 focus:border-brand rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none text-slate-800 dark:text-slate-100 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 dark:text-darkBg-textMuted uppercase tracking-wider">Password</label>
              <div className="relative">
                <FiLock className="absolute left-3 top-3.5 text-slate-400 text-base" />
                <input
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full bg-slate-50 dark:bg-darkBg border border-slate-200 dark:border-darkBg-border/80 focus:border-brand rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none text-slate-800 dark:text-slate-100 transition-colors"
                />
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold py-3.5 rounded-2xl transition-all shadow-md shadow-brand/10 text-sm mt-2 select-none"
            >
              {authLoading ? 'Verifying credentials...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {/* Toggle Panel option */}
          <div className="text-center pt-2 select-none">
            <p className="text-xs font-medium text-slate-500 dark:text-darkBg-textMuted">
              {isLogin ? "Don't have an account yet?" : 'Already registered with us?'}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setFormData({ username: '', email: '', password: '', fullName: '' });
                }}
                className="text-brand dark:text-brand-light font-bold hover:underline ml-1.5"
              >
                {isLogin ? 'Register Here' : 'Log In Here'}
              </button>
            </p>
          </div>

        </div>
      </div>

    </div>
  );
};

export default Auth;
