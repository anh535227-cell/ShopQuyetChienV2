export interface LoginFormInput {
  email: string;
  password: string;
}

export interface RegisterFormInput {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
  defaultAddress: string;
}

export interface ProfileUpdateInput {
  fullName: string;
  phone: string;
  defaultAddress: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VN_PHONE_REGEX = /^0[0-9]{9,10}$/;

export function normalizeVietnamesePhone(raw: string): string {
  return raw.replace(/[\s.-]/g, '').trim();
}

export function getUserInitials(name?: string | null, email?: string | null): string {
  const clean = (name ?? '').trim();
  if (clean) {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }
  const emailHead = (email ?? '').split('@')[0]?.trim();
  return emailHead ? emailHead.slice(0, 2).toUpperCase() : 'KH';
}

export function validateLoginForm(input: LoginFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const email = input.email.trim();
  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    errors.email = 'Vui lòng nhập địa chỉ email hợp lệ.';
  }
  if (input.password.length < 6) {
    errors.password = 'Mật khẩu cần tối thiểu 6 ký tự.';
  }
  return errors;
}

export function validateRegisterForm(input: RegisterFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const phone = normalizeVietnamesePhone(input.phone);
  const email = input.email.trim();
  const defaultAddress = input.defaultAddress.trim();

  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Họ tên cần từ 2 đến 120 ký tự.';
  }
  if (!VN_PHONE_REGEX.test(phone)) {
    errors.phone = 'Số điện thoại không hợp lệ (cần 10–11 số, bắt đầu bằng 0).';
  }
  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    errors.email = 'Vui lòng nhập địa chỉ email hợp lệ.';
  }
  if (input.password.length < 6 || input.password.length > 128) {
    errors.password = 'Mật khẩu cần từ 6 ký tự trở lên.';
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Mật khẩu xác nhận chưa trùng khớp.';
  }
  if (defaultAddress.length > 300) {
    errors.defaultAddress = 'Địa chỉ mặc định tối đa 300 ký tự.';
  }

  return errors;
}

export function validateProfileUpdateForm(input: ProfileUpdateInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const phone = normalizeVietnamesePhone(input.phone);
  const defaultAddress = input.defaultAddress.trim();

  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Họ tên cần từ 2 đến 120 ký tự.';
  }
  if (phone.length > 0 && !VN_PHONE_REGEX.test(phone)) {
    errors.phone = 'Số điện thoại không hợp lệ (cần 10–11 số, bắt đầu bằng 0).';
  }
  if (defaultAddress.length > 300) {
    errors.defaultAddress = 'Địa chỉ mặc định tối đa 300 ký tự.';
  }
  return errors;
}

export interface TranslatedAuthError {
  message: string;
  needsEmailProviderSetup: boolean;
}

export function translateFirebaseAuthError(error: unknown): TranslatedAuthError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as {code?: unknown}).code)
      : error instanceof Error
        ? error.message
        : String(error);

  if (code.includes('auth/operation-not-allowed')) {
    return {
      message:
        'Phương thức đăng ký/đăng nhập bằng Email & Mật khẩu chưa được bật trong Firebase Console. Bạn có thể dùng "Đăng nhập bằng Google" ngay bên dưới hoặc bật Email/Password trong Firebase Authentication.',
      needsEmailProviderSetup: true,
    };
  }
  if (code.includes('auth/email-already-in-use')) {
    return {
      message: 'Email này đã được đăng ký trước đó. Vui lòng chuyển sang tab Đăng nhập.',
      needsEmailProviderSetup: false,
    };
  }
  if (
    code.includes('auth/invalid-credential') ||
    code.includes('auth/wrong-password') ||
    code.includes('auth/user-not-found')
  ) {
    return {
      message: 'Email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.',
      needsEmailProviderSetup: false,
    };
  }
  if (code.includes('auth/invalid-email')) {
    return {
      message: 'Định dạng email không hợp lệ.',
      needsEmailProviderSetup: false,
    };
  }
  if (code.includes('auth/weak-password')) {
    return {
      message: 'Mật khẩu quá yếu, vui lòng chọn tối thiểu 6 ký tự.',
      needsEmailProviderSetup: false,
    };
  }
  if (code.includes('auth/too-many-requests')) {
    return {
      message: 'Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.',
      needsEmailProviderSetup: false,
    };
  }
  if (code.includes('auth/popup-closed-by-user') || code.includes('auth/cancelled-popup-request')) {
    return {
      message: 'Cửa sổ đăng nhập Google đã được đóng trước khi hoàn tất.',
      needsEmailProviderSetup: false,
    };
  }

  return {
    message: 'Không thể xác thực tài khoản lúc này. Vui lòng thử lại.',
    needsEmailProviderSetup: false,
  };
}
