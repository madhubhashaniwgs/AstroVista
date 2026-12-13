import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { useThemeColors } from '../../theme/ThemeContext';
import { radius } from '../../theme/tokens/radius';
import { spacing } from '../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../theme/tokens/typography';

const MIN_TOUCH_HEIGHT = 48;

export interface InputProps
  extends Omit<TextInputProps, 'style' | 'value' | 'onChangeText'> {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  error?: string;
  disabled?: boolean;
  editable?: boolean;
  style?: StyleProp<ViewStyle>;
  onFocus?: TextInputProps['onFocus'];
  onBlur?: TextInputProps['onBlur'];
}

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType,
  autoCapitalize,
  error,
  disabled = false,
  editable = true,
  style,
  onFocus,
  onBlur,
  ...rest
}: InputProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const colors = useThemeColors();

  const isEditable = editable && !disabled;
  const showToggle = secureTextEntry;
  const inputBorderColor = error
    ? colors.error.main
    : isFocused
      ? colors.primary.main
      : colors.border.default;

  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        <Text style={[styles.label, { color: colors.text.secondary }]}>
          {label}
        </Text>
      ) : null}

      <View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.text.tertiary}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={isEditable}
          onFocus={event => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          accessibilityLabel={label ?? placeholder}
          accessibilityState={{ disabled: !isEditable }}
          style={[
            styles.input,
            {
              borderColor: inputBorderColor,
              color: colors.text.primary,
              backgroundColor: colors.surface.primary,
            },
            !isEditable && styles.inputDisabled,
            showToggle && styles.inputWithToggle,
          ]}
          {...rest}
        />

        {showToggle ? (
          <Pressable
            onPress={() => setIsPasswordVisible(prev => !prev)}
            disabled={!isEditable}
            accessibilityRole="button"
            accessibilityLabel={
              isPasswordVisible ? 'Hide password' : 'Show password'
            }
            accessibilityState={{ disabled: !isEditable }}
            hitSlop={8}
            style={[styles.toggle, !isEditable && styles.toggleDisabled]}
          >
            <Feather
              name={isPasswordVisible ? 'eye-off' : 'eye'}
              size={20}
              color={colors.text.secondary}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text style={[styles.error, { color: colors.error.main }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    marginBottom: spacing[1],
  },
  input: {
    minHeight: MIN_TOUCH_HEIGHT,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontSize: fontSizes.md,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  inputWithToggle: {
    paddingRight: spacing[12],
  },
  toggle: {
    position: 'absolute',
    right: spacing[3],
    top: 0,
    bottom: 0,
    minWidth: MIN_TOUCH_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleDisabled: {
    opacity: 0.5,
  },
  error: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.xs,
    marginTop: spacing[1],
  },
});
