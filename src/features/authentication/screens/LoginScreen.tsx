import React, { useMemo, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { AuthStackParamList } from '../../../app/navigation/types';
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { spacing } from '../../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import { clearAuthError, loginUser } from '../authSlice';
import {
  EMPTY_LOGIN_FORM,
  validateLoginForm,
  type LoginFormErrors,
  type LoginFormValues,
} from '../validation';
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

type LoginScreenProps = NativeStackScreenProps<
  AuthStackParamList,
  'Login'
>;

export function LoginScreen({ navigation }: LoginScreenProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const dispatch = useAppDispatch();
  const status = useAppSelector(state => state.auth.status);
  const authError = useAppSelector(state => state.auth.error);

  const [form, setForm] = useState<LoginFormValues>(EMPTY_LOGIN_FORM);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const isSubmitting = status === 'loading';

  const updateField = (field: keyof LoginFormValues, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (authError) {
      dispatch(clearAuthError());
    }
  };

  const handleSubmit = () => {
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateLoginForm(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    Keyboard.dismiss();
    dispatch(
      loginUser({
        username: form.username.trim(),
        password: form.password,
      }),
    );
  };

  return (
    <AuthLayout
      heading="Welcome back"
      subheading="Sign in to explore AstroVista"
    >
      <View style={styles.form}>
        <Input
          label="Username"
          value={form.username}
          onChangeText={text => updateField('username', text)}
          placeholder="e.g. emilys"
          autoCapitalize="none"
          autoComplete="username"
          editable={!isSubmitting}
          error={errors.username}
        />

        <Input
          label="Password"
          value={form.password}
          onChangeText={text => updateField('password', text)}
          placeholder="Your password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          editable={!isSubmitting}
          error={errors.password}
        />

        {authError ? (
          <Text style={styles.submitError}>{authError}</Text>
        ) : null}

        <Button
          title="Sign In"
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={isSubmitting}
          fullWidth
        />

        <Button
          title="Create an account"
          variant="outline"
          onPress={() => navigation.navigate('Register')}
          disabled={isSubmitting}
          fullWidth
        />
      </View>
    </AuthLayout>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  form: {
    gap: spacing[4],
  },
  submitError: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.error.main,
    textAlign: 'center',
  },
});
