import type { Meta, StoryObj } from '@storybook/react-vite';
import AverageRatingWidget from './AverageRatingWidget';

const meta = {
  title: 'Dashboard/Note moyenne',
  component: AverageRatingWidget,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof AverageRatingWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'success',
    averageRating: 6.78,
  },
};

export const Loading: Story = {
  args: {
    status: 'loading',
  },
};

export const NoRatings: Story = {
  args: {
    status: 'empty',
  },
};

export const Error: Story = {
  args: {
    status: 'error',
  },
};
