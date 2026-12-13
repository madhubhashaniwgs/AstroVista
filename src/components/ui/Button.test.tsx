import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { Button } from './Button';

describe('Button (RNTL)', () => {
  it('renders its title and fires onPress when pressed', async () => {
    const onPress = jest.fn();
    const { getByText, getByRole } = await render(
      <Button title="Sign In" onPress={onPress} />,
    );

    expect(getByText('Sign In')).toBeTruthy();
    fireEvent.press(getByRole('button', { name: 'Sign In' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress while disabled', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <Button title="Retry" onPress={onPress} disabled />,
    );

    fireEvent.press(getByRole('button', { name: 'Retry' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows a busy indicator instead of the label while loading', async () => {
    const onPress = jest.fn();
    const { queryByText, getByRole } = await render(
      <Button title="Save" onPress={onPress} loading />,
    );

    expect(queryByText('Save')).toBeNull();
    const button = getByRole('button', { name: 'Save' });
    expect(button.props.accessibilityState).toMatchObject({
      disabled: true,
      busy: true,
    });
  });
});
