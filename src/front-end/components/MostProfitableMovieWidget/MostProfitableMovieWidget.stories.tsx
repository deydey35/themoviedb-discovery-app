import type { Meta, StoryObj } from '@storybook/react-vite';
import MostProfitableMovieWidget from './MostProfitableMovieWidget';

const meta = {
  title: 'Dashboard/Film le plus rentable',
  component: MostProfitableMovieWidget,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "Le widget affiche le ROI fourni par l'appelant. Aucune formule ni règle d'éligibilité n'est calculée ou supposée ici; valider ces règles avant de relier le widget aux données réelles.",
      },
    },
  },
} satisfies Meta<typeof MostProfitableMovieWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Le Retour du roi',
      release_date: '2003-12-17',
      poster_path: '/return-of-the-king.jpg',
      roiPercentage: 69667.36,
    },
  },
};

export const PosterAbsent: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Film sans affiche',
      release_date: null,
      poster_path: null,
      roiPercentage: 125.5,
    },
  },
};

export const RoiInconnu: Story = {
  args: {
    status: 'success',
    movie: {
      title: 'Film sans ROI disponible',
      release_date: '2021-06-11',
      poster_path: null,
      roiPercentage: null,
    },
  },
};

export const NoEligibleMovie: Story = {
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
