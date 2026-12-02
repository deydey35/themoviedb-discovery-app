import type { Meta, StoryObj } from '@storybook/react-vite';
import DominantGenreWidget from './DominantGenreWidget';

const meta = {
  title: 'Dashboard/Genre dominant',
  component: DominantGenreWidget,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof DominantGenreWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'success',
    genreName: 'Drame',
    movieCount: 322,
  },
};

export const LongName: Story = {
  args: {
    status: 'success',
    genreName: 'Science-fiction historique et aventures intergalactiques',
    movieCount: 322,
  },
};

export const NoGenre: Story = {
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
