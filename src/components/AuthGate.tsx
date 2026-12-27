import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  getFirebaseErrorMessage,
  googleProvider,
} from '../lib/firebase';

interface AuthGateProps {
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccess: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  initialMode,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Harap isi email dan password.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        if (username.trim()) {
          await updateProfile(cred.user, { displayName: username.trim() });
        }
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
      onSuccess();
    } catch (err) {
      setErrorMsg(getFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess();
    } catch (err) {
      setErrorMsg(getFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 bg-[#090A0D]/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md bg-[#111318] border border-zinc-800 p-6 sm:p-8 space-y-6 my-auto"
      >
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Halaman Utama</span>
        </button>

        <div className="space-y-3">
          <img
            src="/assets/aistudio/IMG_3264_c379e2df.PNG"
            alt="Logo NMC FX"
            className="w-14 h-14 object-contain bg-black border border-zinc-800 p-1"
          />
          <div className="space-y-1.5">
            <div className="font-display font-extrabold text-2xl tracking-tight text-white">
              {mode === 'login' ? 'Masuk Area Member' : 'Daftar Akun Member'}
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {mode === 'login'
                ? 'Gunakan email terdaftar untuk membuka sinyal, kompetisi MT5, dan analitik komunitas.'
                : 'Buat akun baru menggunakan email Anda untuk bergabung di no mc community.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 border border-zinc-800 bg-[#090A0D] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[#D9A436] text-[#090A0D]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-[#D9A436] text-[#090A0D]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Daftar Baru
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs leading-relaxed">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-username" className="block text-xs font-medium text-zinc-300">
                Nama / Alias Trader
              </label>
              <input
                id="auth-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: TraderPro_ID"
                className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 focus:border-[#D9A436] focus:outline-none text-sm text-white placeholder:text-zinc-600"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-300">
              Alamat Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="anda@email.com"
              className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 focus:border-[#D9A436] focus:outline-none text-sm text-white placeholder:text-zinc-600"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-300">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full px-3.5 py-2.5 pr-10 bg-[#090A0D] border border-zinc-700 focus:border-[#D9A436] focus:outline-none text-sm text-white placeholder:text-zinc-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#D9A436] hover:bg-[#f0c35a] disabled:opacity-60 text-[#090A0D] font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{mode === 'login' ? 'Masuk ke Member Area' : 'Buat Akun & Masuk'}</span>
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-800" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-[#111318] px-3 text-zinc-500">atau</span>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="w-full py-2.5 px-4 border border-zinc-700 hover:border-zinc-500 bg-[#090A0D] text-sm font-medium text-zinc-200 transition-colors cursor-pointer disabled:opacity-60"
        >
          Lanjutkan dengan Akun Google
        </button>

        <p className="text-xs text-zinc-500 leading-relaxed pt-1 border-t border-zinc-800/80">
          Mode Admin aktif otomatis hanya untuk email <span className="text-zinc-300 font-mono">{ADMIN_EMAIL}</span>.
        </p>
      </motion.div>
    </motion.div>
  );
};
