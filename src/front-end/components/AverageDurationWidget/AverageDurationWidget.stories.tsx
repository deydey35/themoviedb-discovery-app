import type { Meta, StoryObj } from '@storybook/react-vite';
import AverageDurationWidget from './AverageDurationWidget';

const meta = {
  title: 'Dashboard/Durée moyenne',
  component: AverageDurationWidget,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof AverageDurationWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Available: Story = {
  args: {
    status: 'success',
    averageDurationMinutes: 107,
  },
};

export const Loading: Story = {
  args: {
    status: 'loading',
  },
};

export const Empty: Story = {
  args: {
    status: 'empty',
  },
};

export const Error: Story = {
  args: {
    status: 'error',
  },
};
