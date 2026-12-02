import type { Meta, StoryObj } from '@storybook/react-vite';
import LeastProfitableMovieWidget from './LeastProfitableMovieWidget';

const meta = {
  title: 'Dashboard/Film le moins rentable',
  component: LeastProfitableMovieWidget,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "Le widget affiche le ROI fourni par l'appelant. Aucune formule ni règle d'éligibilité n'est calculée ou supposée ici; valider ces règles avant de relier le widget aux données réelles.",
      },
    },
  },
} satisfies Meta<typeof LeastProfitableMovieWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Film à perte totale',
      release_date: '2022-10-07',
      poster_path: '/film-loss.jpg',
      roiPercentage: -100,
    },
  },
};

export const ZeroRoi: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Film à ROI nul',
      release_date: '2020-03-13',
      poster_path: null,
      roiPercentage: 0,
    },
  },
};

export const RoiInconnu: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Film sans ROI disponible',
      release_date: null,
      poster_path: null,
      roiPercentage: null,
    },
  },
};

export const PosterAbsent: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Film sans affiche',
      release_date: '2019-08-21',
      poster_path: null,
      roiPercentage: -42.5,
    },
  },
};

export const Empty: Story = {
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
