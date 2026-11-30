import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, User as UserIcon, X} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {auth, googleProvider} from '../firebase';
import {upsertCustomerProfileOnAuth, type CustomerProfile} from '../services/customerService';
import {
  normalizeVietnamesePhone,
  translateFirebaseAuthError,
  validateLoginForm,
  validateRegisterForm,
  type LoginFormInput,
  type RegisterFormInput,
} from '../utils/authValidation';

interface CustomerAuthModalProps {
  isOpen: boolean;
  initialTab?: 'login' | 'register';
  onClose: () => void;
  onAuthSuccess: (profile: CustomerProfile) => void;
}

const INITIAL_LOGIN: LoginFormInput = {
  email: '',
  password: '',
};

const INITIAL_REGISTER: RegisterFormInput = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
  defaultAddress: '',
};

export function CustomerAuthModal({
  isOpen,
  initialTab = 'login',
  onClose,
  onAuthSuccess,
}: CustomerAuthModalProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);
  const [loginForm, setLoginForm] = useState<LoginFormInput>(INITIAL_LOGIN);
  const [registerForm, setRegisterForm] = useState<RegisterFormInput>(INITIAL_REGISTER);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsEmailSetupHint, setNeedsEmailSetupHint] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setErrors({});
      setAuthError(null);
      setResetMessage(null);
      setNeedsEmailSetupHint(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const switchTab = (tab: 'login' | 'register') => {
    setActiveTab(tab);
    setErrors({});
    setAuthError(null);
    setResetMessage(null);
    setNeedsEmailSetupHint(false);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateLoginForm(loginForm);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setAuthError(null);
    setResetMessage(null);
    setNeedsEmailSetupHint(false);
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        loginForm.email.trim(),
        loginForm.password
      );
      const profile = await upsertCustomerProfileOnAuth({
        uid: cred.user.uid,
        fullName: cred.user.displayName ?? '',
        email: cred.user.email ?? loginForm.email.trim(),
      });
      setLoginForm(INITIAL_LOGIN);
      onAuthSuccess(profile);
      onClose();
    } catch (error) {
      const translated = translateFirebaseAuthError(error);
      setAuthError(translated.message);
      setNeedsEmailSetupHint(translated.needsEmailProviderSetup);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateRegisterForm(registerForm);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setAuthError(null);
    setResetMessage(null);
    setNeedsEmailSetupHint(false);
    try {
      const cleanEmail = registerForm.email.trim();
      const cleanName = registerForm.fullName.trim();
      const cleanPhone = normalizeVietnamesePhone(registerForm.phone);
      const cleanAddress = registerForm.defaultAddress.trim();

      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, registerForm.password);
      await updateProfile(cred.user, {displayName: cleanName}).catch(() => {});
      void sendEmailVerification(cred.user).catch(() => {});

      const profile = await upsertCustomerProfileOnAuth({
        uid: cred.user.uid,
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        defaultAddress: cleanAddress,
      });

      setRegisterForm(INITIAL_REGISTER);
      onAuthSuccess(profile);
      onClose();
    } catch (error) {
      const translated = translateFirebaseAuthError(error);
      setAuthError(translated.message);
      setNeedsEmailSetupHint(translated.needsEmailProviderSetup);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setAuthError(null);
    setResetMessage(null);
    setNeedsEmailSetupHint(false);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await upsertCustomerProfileOnAuth({
        uid: cred.user.uid,
        fullName: cred.user.displayName ?? '',
        email: cred.user.email ?? '',
      });
      onAuthSuccess(profile);
      onClose();
    } catch (error) {
      const translated = translateFirebaseAuthError(error);
      setAuthError(translated.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = loginForm.email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrors((prev) => ({
        ...prev,
        email: 'Vui lòng nhập email của bạn ở ô bên trên để nhận liên kết đặt lại mật khẩu.',
      }));
      return;
    }
    setSubmitting(true);
    setAuthError(null);
    setResetMessage(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResetMessage(`Đã gửi hướng dẫn đặt lại mật khẩu tới ${cleanEmail}. Vui lòng kiểm tra hộp thư.`);
    } catch (error) {
      const translated = translateFirebaseAuthError(error);
      setAuthError(translated.message);
      setNeedsEmailSetupHint(translated.needsEmailProviderSetup);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập và đăng ký tài khoản khách hàng"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#121916] w-full max-w-md rounded-2xl border border-[#263B30] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col text-[#EDF2EE]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#23332A] flex items-center justify-between gap-3 bg-[#0E1411] shrink-0">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6EE7B7]">
              Shop Tiến Anh Quyết Chiến
            </p>
            <h2 className="font-display text-lg font-bold text-[#EDF2EE]">
              {activeTab === 'login' ? 'Đăng nhập khách hàng' : 'Đăng ký tài khoản mới'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ tài khoản"
            className="p-1.5 text-[#A8BAB0] hover:text-[#EDF2EE] bg-[#17211C] border border-[#263B30] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4 shrink-0">
          <div
            role="tablist"
            aria-label="Chọn đăng nhập hoặc đăng ký"
            className="grid grid-cols-2 p-1 bg-[#0E1411] border border-[#23332A] rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'login'}
              onClick={() => switchTab('login')}
              className={`py-2 text-sm font-semibold rounded-lg cursor-pointer ${
                activeTab === 'login'
                  ? 'bg-[#1E5E42] text-white'
                  : 'text-[#A8BAB0] hover:text-[#EDF2EE]'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'register'}
              onClick={() => switchTab('register')}
              className={`py-2 text-sm font-semibold rounded-lg cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-[#1E5E42] text-white'
                  : 'text-[#A8BAB0] hover:text-[#EDF2EE]'
              }`}
            >
              Đăng ký
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-xs text-rose-300 space-y-1.5"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p>{authError}</p>
              </div>
              {needsEmailSetupHint && (
                <p className="text-[11px] text-rose-200 pl-6">
                  Hướng dẫn chủ shop: Vào Firebase Console &rarr; Authentication &rarr; Sign-in
                  method &rarr; Add new provider &rarr; bật <strong>Email/Password</strong>.
                </p>
              )}
            </div>
          )}

          {resetMessage && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-[#173325] border border-[#2E6B4D] text-xs text-[#6EE7B7] flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p>{resetMessage}</p>
            </div>
          )}

          {/* Primary 1-Click Google Sign-In */}
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 px-4 bg-[#17211C] border border-[#263B30] hover:border-[#3A6850] hover:bg-[#1C2A23] text-[#EDF2EE] text-sm font-semibold rounded-lg flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Tiếp tục nhanh với Google</span>
          </button>

          {/* Email & Password Divider */}
          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-[#23332A]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#121916] px-3 text-[#7F9488]">Hoặc dùng Email &amp; Mật khẩu</span>
            </div>
          </div>

          {activeTab === 'login' ? (
            <form
              key="customer-login-form"
              onSubmit={handleLoginSubmit}
              className="space-y-4"
              noValidate
            >
              <div>
                <label htmlFor="auth-login-email" className="block text-xs font-semibold text-[#EDF2EE] mb-1.5">
                  Email *
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#7F9488] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-login-email"
                    type="email"
                    autoComplete="email"
                    value={loginForm.email}
                    onChange={(e) => {
                      setLoginForm((prev) => ({...prev, email: e.target.value}));
                      if (errors.email) setErrors((prev) => ({...prev, email: ''}));
                    }}
                    placeholder="khachhang@gmail.com"
                    className="w-full h-10 pl-9 pr-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="auth-login-password" className="block text-xs font-semibold text-[#EDF2EE]">
                    Mật khẩu *
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs font-medium text-[#6EE7B7] hover:underline cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[#7F9488] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginForm.password}
                    onChange={(e) => {
                      setLoginForm((prev) => ({...prev, password: e.target.value}));
                      if (errors.password) setErrors((prev) => ({...prev, password: ''}));
                    }}
                    placeholder="Nhập mật khẩu"
                    className="w-full h-10 pl-9 pr-10 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7F9488] hover:text-[#EDF2EE] cursor-pointer rounded"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                key="submit-login-btn"
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </form>
          ) : (
            <form
              key="customer-register-form"
              onSubmit={handleRegisterSubmit}
              className="space-y-3.5"
              noValidate
            >
              <div>
                <label htmlFor="auth-reg-fullname" className="block text-xs font-semibold text-[#EDF2EE] mb-1">
                  Họ và tên *
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-[#7F9488] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-reg-fullname"
                    type="text"
                    autoComplete="name"
                    value={registerForm.fullName}
                    onChange={(e) => {
                      setRegisterForm((prev) => ({...prev, fullName: e.target.value}));
                      if (errors.fullName) setErrors((prev) => ({...prev, fullName: ''}));
                    }}
                    placeholder="Ví dụ: Nguyễn Minh Quân"
                    className="w-full h-10 pl-9 pr-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                </div>
                {errors.fullName && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="auth-reg-phone" className="block text-xs font-semibold text-[#EDF2EE] mb-1">
                  Số điện thoại *
                </label>
                <input
                  id="auth-reg-phone"
                  type="tel"
                  autoComplete="tel"
                  value={registerForm.phone}
                  onChange={(e) => {
                    setRegisterForm((prev) => ({...prev, phone: e.target.value}));
                    if (errors.phone) setErrors((prev) => ({...prev, phone: ''}));
                  }}
                  placeholder="Ví dụ: 0988246810"
                  className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                />
                {errors.phone && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="auth-reg-email" className="block text-xs font-semibold text-[#EDF2EE] mb-1">
                  Email *
                </label>
                <input
                  id="auth-reg-email"
                  type="email"
                  autoComplete="email"
                  value={registerForm.email}
                  onChange={(e) => {
                    setRegisterForm((prev) => ({...prev, email: e.target.value}));
                    if (errors.email) setErrors((prev) => ({...prev, email: ''}));
                  }}
                  placeholder="khachhang@gmail.com"
                  className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                />
                {errors.email && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-reg-password" className="block text-xs font-semibold text-[#EDF2EE] mb-1">
                    Mật khẩu *
                  </label>
                  <input
                    id="auth-reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={registerForm.password}
                    onChange={(e) => {
                      setRegisterForm((prev) => ({...prev, password: e.target.value}));
                      if (errors.password) setErrors((prev) => ({...prev, password: ''}));
                    }}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                  {errors.password && (
                    <p className="text-xs text-rose-400 mt-1" role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="auth-reg-confirm" className="block text-xs font-semibold text-[#EDF2EE] mb-1">
                    Nhập lại mật khẩu *
                  </label>
                  <input
                    id="auth-reg-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={registerForm.confirmPassword}
                    onChange={(e) => {
                      setRegisterForm((prev) => ({...prev, confirmPassword: e.target.value}));
                      if (errors.confirmPassword)
                        setErrors((prev) => ({...prev, confirmPassword: ''}));
                    }}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                  {errors.confirmPassword && (
                    <p className="text-xs text-rose-400 mt-1" role="alert">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="auth-reg-address" className="block text-xs font-semibold text-[#EDF2EE] mb-1">
                  Địa chỉ giao hàng mặc định (tùy chọn)
                </label>
                <input
                  id="auth-reg-address"
                  type="text"
                  autoComplete="street-address"
                  value={registerForm.defaultAddress}
                  onChange={(e) => {
                    setRegisterForm((prev) => ({...prev, defaultAddress: e.target.value}));
                    if (errors.defaultAddress)
                      setErrors((prev) => ({...prev, defaultAddress: ''}));
                  }}
                  placeholder="Số nhà, tên đường, quận/huyện..."
                  className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                />
                {errors.defaultAddress && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.defaultAddress}
                  </p>
                )}
              </div>

              <button
                key="submit-register-btn"
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
