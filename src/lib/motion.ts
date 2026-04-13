import { Transition, Spring } from 'framer-motion';

export const springPresets = {
  snappy: { type: 'spring', stiffness: 400, damping: 30 } as Spring,
  gentle: { type: 'spring', stiffness: 300, damping: 35 } as Spring,
  bouncy: { type: 'spring', stiffness: 500, damping: 25 } as Spring,
  smooth: { type: 'spring', stiffness: 200, damping: 40 } as Spring,
  inertia: { type: 'spring', stiffness: 150, damping: 20 } as Spring,
};

export const fadeInUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: springPresets.gentle,
};

export const hoverLift = {
  rest: { scale: 1, y: 0 },
  hover: { scale: 1.02, y: -2 },
};

export const staggerContainer = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07 },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: springPresets.gentle as Transition },
};
