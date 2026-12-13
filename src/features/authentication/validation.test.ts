import {
  EMPTY_LOGIN_FORM,
  EMPTY_REGISTER_FORM,
  MIN_PASSWORD_LENGTH,
  validateLoginForm,
  validateRegisterForm,
  type RegisterFormValues,
} from './validation';

const VALID_REGISTER: RegisterFormValues = {
  firstName: 'Emily',
  lastName: 'Johnson',
  email: 'emily@example.com',
  username: 'emilys',
  password: 'password123',
  confirmPassword: 'password123',
};

describe('validateLoginForm', () => {
  it('requires username and password', () => {
    const errors = validateLoginForm(EMPTY_LOGIN_FORM);
    expect(errors.username).toBe('Username is required.');
    expect(errors.password).toBe('Password is required.');
  });

  it('treats whitespace-only values as missing', () => {
    const errors = validateLoginForm({
      username: '   ',
      password: '\t',
    });
    expect(errors.username).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  it('accepts a filled form', () => {
    expect(
      validateLoginForm({ username: 'emilys', password: 'secret' }),
    ).toEqual({});
  });
});

describe('validateRegisterForm', () => {
  it('requires every field', () => {
    const errors = validateRegisterForm(EMPTY_REGISTER_FORM);
    expect(Object.keys(errors)).toHaveLength(6);
    expect(errors.firstName).toBe('First name is required.');
    expect(errors.confirmPassword).toBe(
      'Confirm password is required.',
    );
  });

  it('rejects an invalid email', () => {
    const errors = validateRegisterForm({
      ...VALID_REGISTER,
      email: 'not-an-email',
    });
    expect(errors.email).toBe('Enter a valid email address.');
  });

  it('accepts a valid email shape', () => {
    const errors = validateRegisterForm({
      ...VALID_REGISTER,
      email: 'a.b+tag@sub.example.co',
    });
    expect(errors.email).toBeUndefined();
  });

  it('enforces the minimum password length', () => {
    const short = 'a'.repeat(MIN_PASSWORD_LENGTH - 1);
    const errors = validateRegisterForm({
      ...VALID_REGISTER,
      password: short,
      confirmPassword: short,
    });
    expect(errors.password).toBe(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    );
  });

  it('rejects mismatched confirmation only when both are filled', () => {
    const errors = validateRegisterForm({
      ...VALID_REGISTER,
      confirmPassword: 'different-password',
    });
    expect(errors.confirmPassword).toBe('Passwords do not match.');

    // Blank confirm already reports "required", not "mismatch".
    const blankConfirm = validateRegisterForm({
      ...VALID_REGISTER,
      confirmPassword: '',
    });
    expect(blankConfirm.confirmPassword).toBe(
      'Confirm password is required.',
    );
  });

  it('returns no errors for a valid form', () => {
    expect(validateRegisterForm(VALID_REGISTER)).toEqual({});
  });
});
