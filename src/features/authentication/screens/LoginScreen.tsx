import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { AuthStackParamList } from '../../../app/navigation/types';
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import { colors } from '../../../theme/tokens/colors';
import { radius } from '../../../theme/tokens/radius';
import { spacing } from '../../../theme/tokens/spacing';
import { clearAuthError, loginUser } from '../authSlice';
import {
  EMPTY_LOGIN_FORM,
  validateLoginForm,
  type LoginFormErrors,
  type LoginFormValues,
} from '../validation';

type LoginScreenProps = NativeStackScreenProps<
  AuthStackParamList,
  'Login'
>;

export function LoginScreen({ navigation }: LoginScreenProps) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(state => state.auth.status);
  const authError = useAppSelector(state => state.auth.error);

  const [form, setForm] = useState<LoginFormValues>(EMPTY_LOGIN_FORM);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const isSubmitting = status === 'loading';

  useEffect(() => {
    if (status === 'authenticated') {
      navigation.getParent()?.navigate('Main');
    }
  }, [status, navigation]);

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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Sign in to explore AstroVista</Text>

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
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing[6],
  },
  card: {
    backgroundColor: colors.surface.primary,
    borderRadius: radius.xl,
    padding: spacing[6],
  },
  title: {
    fontSize: fontSizes['2xl'],
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights['2xl'],
    letterSpacing: letterSpacing.normal,
    color: colors.text.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: spacing[1],
    marginBottom: spacing[6],
  },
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
