import type { Meta, StoryObj } from '@storybook/react-vite';
import GenreCountWidget from './GenreCountWidget';

const meta = {
  title: 'Dashboard/Genres représentés',
  component: GenreCountWidget,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof GenreCountWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'success',
    genreCount: 19,
  },
};

export const ZeroGenres: Story = {
  args: {
    status: 'success',
    genreCount: 0,
  },
};

export const NoData: Story = {
  args: {
    status: 'empty',
  },
};

export const Loading: Story = {
  args: {
    status: 'loading',
  },
};

export const Error: Story = {
  args: {
    status: 'error',
  },
};
