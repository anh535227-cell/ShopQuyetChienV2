import assert from 'node:assert/strict';
import test from 'node:test';
import {
  translateFirebaseAuthError,
  validateLoginForm,
  validateProfileUpdateForm,
  validateRegisterForm,
} from './authValidation';

test('validateLoginForm validates email format and password length', () => {
  const invalid = validateLoginForm({email: 'sai-email', password: '123'});
  assert.ok(invalid.email);
  assert.ok(invalid.password);

  const valid = validateLoginForm({email: 'khach@example.com', password: 'matkhau123'});
  assert.deepEqual(valid, {});
});

test('validateRegisterForm enforces Vietnamese phone, matching password, and full name', () => {
  const invalid = validateRegisterForm({
    fullName: 'A',
    phone: '12345',
    email: 'khach@example.com',
    password: 'abc',
    confirmPassword: 'xyz',
    defaultAddress: '',
  });
  assert.ok(invalid.fullName);
  assert.ok(invalid.phone);
  assert.ok(invalid.password);
  assert.ok(invalid.confirmPassword);

  const valid = validateRegisterForm({
    fullName: 'Nguyễn Minh Quân',
    phone: '0988 246 810',
    email: 'quan@example.com',
    password: 'secret99',
    confirmPassword: 'secret99',
    defaultAddress: '128 Cầu Giấy, Hà Nội',
  });
  assert.deepEqual(valid, {});
});

test('validateProfileUpdateForm allows empty optional phone or valid 10-11 digit phone', () => {
  assert.deepEqual(
    validateProfileUpdateForm({
      fullName: 'Trần Văn Nam',
      phone: '',
      defaultAddress: '',
    }),
    {}
  );

  const badPhone = validateProfileUpdateForm({
    fullName: 'Trần Văn Nam',
    phone: '84988246810',
    defaultAddress: 'Hà Nội',
  });
  assert.ok(badPhone.phone);
});

test('translateFirebaseAuthError flags auth/operation-not-allowed clearly', () => {
  const opNotAllowed = translateFirebaseAuthError({code: 'auth/operation-not-allowed'});
  assert.equal(opNotAllowed.needsEmailProviderSetup, true);
  assert.match(opNotAllowed.message, /Firebase Console/i);

  const wrongCreds = translateFirebaseAuthError({code: 'auth/invalid-credential'});
  assert.equal(wrongCreds.needsEmailProviderSetup, false);
  assert.match(wrongCreds.message, /chưa chính xác/i);
});

test('getUserInitials derives 2-letter initials from full name or email', async () => {
  const {getUserInitials} = await import('./authValidation');
  assert.equal(getUserInitials('Nguyễn Tiến Anh', 'anh@gmail.com'), 'NA');
  assert.equal(getUserInitials('', 'khachhang@gmail.com'), 'KH');
  assert.equal(getUserInitials('', ''), 'KH');
});
