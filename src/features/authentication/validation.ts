/**
 * Client-side validation for the registration form.
 * Kept separate from the screen component so the rules are pure,
 * testable, and independent of any UI or API concerns.
 */

export interface RegisterFormValues {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export type RegisterFormField = keyof RegisterFormValues;
export type RegisterFormErrors = Partial<Record<RegisterFormField, string>>;

export const EMPTY_REGISTER_FORM: RegisterFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
};

export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const REQUIRED_LABELS: Record<RegisterFormField, string> = {
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email',
  username: 'Username',
  password: 'Password',
  confirmPassword: 'Confirm password',
};

function isBlank(value: string): boolean {
  return value.trim().length === 0;
}

export function validateRegisterForm(
  values: RegisterFormValues,
): RegisterFormErrors {
  const errors: RegisterFormErrors = {};

  (Object.keys(REQUIRED_LABELS) as RegisterFormField[]).forEach(field => {
    if (isBlank(values[field])) {
      errors[field] = `${REQUIRED_LABELS[field]} is required.`;
    }
  });

  if (!errors.email && !EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (!errors.password && values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (
    !errors.confirmPassword &&
    !isBlank(values.confirmPassword) &&
    values.confirmPassword !== values.password
  ) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}
