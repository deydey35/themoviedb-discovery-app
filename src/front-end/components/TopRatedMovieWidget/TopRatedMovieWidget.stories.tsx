import type { Meta, StoryObj } from '@storybook/react-vite';
import TopRatedMovieWidget from './TopRatedMovieWidget';

const meta = {
  title: 'Dashboard/Film le mieux noté',
  component: TopRatedMovieWidget,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof TopRatedMovieWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Le Voyage extraordinaire',
      release_date: '2024-06-15',
      vote_average: 9.1,
      poster_path: '/example-poster.jpg',
    },
  },
};

export const PosterAbsent: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Un film sans affiche',
      release_date: '',
      vote_average: 8.7,
      poster_path: null,
    },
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
