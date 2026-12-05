import React, { useState } from 'react';
import {
  Alert,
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
import { AuthApiError, register } from '../api/authApi';
import {
  EMPTY_REGISTER_FORM,
  validateRegisterForm,
  type RegisterFormErrors,
  type RegisterFormValues,
} from '../validation';

type RegisterScreenProps = NativeStackScreenProps<
  AuthStackParamList,
  'Register'
>;

export function RegisterScreen({ navigation }: RegisterScreenProps) {
  const [form, setForm] = useState<RegisterFormValues>(EMPTY_REGISTER_FORM);
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field: keyof RegisterFormValues, value: string) => {
    const nextForm = { ...form, [field]: value };
    setForm(nextForm);
    setErrors(prev => {
      const next = { ...prev };
      delete next[field];
      if (field === 'password' && nextForm.confirmPassword.trim().length > 0) {
        if (nextForm.confirmPassword !== value) {
          next.confirmPassword = 'Passwords do not match.';
        } else {
          delete next.confirmPassword;
        }
      }
      return next;
    });
    setSubmitError(null);
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateRegisterForm(form);
    setErrors(validationErrors);
    setSubmitError(null);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      Alert.alert(
        'Registration accepted',
        'Your details were accepted by the demo registration service. ' +
          'This is a simulation — accounts are not persistently stored ' +
          'and cannot be used to sign in.',
        [
          {
            text: 'Back to Login',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } catch (error) {
      const message =
        error instanceof AuthApiError
          ? error.message
          : 'Registration failed. Please try again.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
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
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Join AstroVista to explore the cosmos
          </Text>

          <View style={styles.form}>
            <View style={styles.row}>
              <Input
                label="First name"
                value={form.firstName}
                onChangeText={text => updateField('firstName', text)}
                placeholder="Jane"
                autoCapitalize="words"
                autoComplete="given-name"
                editable={!isSubmitting}
                error={errors.firstName}
                style={styles.halfField}
              />
              <Input
                label="Last name"
                value={form.lastName}
                onChangeText={text => updateField('lastName', text)}
                placeholder="Doe"
                autoCapitalize="words"
                autoComplete="family-name"
                editable={!isSubmitting}
                error={errors.lastName}
                style={styles.halfField}
              />
            </View>

            <Input
              label="Email"
              value={form.email}
              onChangeText={text => updateField('email', text)}
              placeholder="jane@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              editable={!isSubmitting}
              error={errors.email}
            />

            <Input
              label="Username"
              value={form.username}
              onChangeText={text => updateField('username', text)}
              placeholder="janedoe"
              autoCapitalize="none"
              autoComplete="username"
              editable={!isSubmitting}
              error={errors.username}
            />

            <Input
              label="Password"
              value={form.password}
              onChangeText={text => updateField('password', text)}
              placeholder="At least 8 characters"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              editable={!isSubmitting}
              error={errors.password}
            />

            <Input
              label="Confirm password"
              value={form.confirmPassword}
              onChangeText={text => updateField('confirmPassword', text)}
              placeholder="Re-enter your password"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              editable={!isSubmitting}
              error={errors.confirmPassword}
            />

            {submitError ? (
              <Text style={styles.submitError}>{submitError}</Text>
            ) : null}

            <Button
              title="Create Account"
              onPress={handleSubmit}
              loading={isSubmitting}
              disabled={isSubmitting}
              fullWidth
            />

            <Button
              title="Back to Login"
              variant="outline"
              onPress={() => navigation.goBack()}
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
  row: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  halfField: {
    flex: 1,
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
