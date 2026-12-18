import type { SampleQuestion } from '../types';

export const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    id: 'motion',
    topic: 'Motion',
    label: 'Accelerating from rest',
    text: 'A car starts from rest and accelerates uniformly at 2 m/s² for 5 s. What is its final velocity?',
    accent: 'green'
  },
  {
    id: 'free-fall',
    topic: 'Free fall',
    label: 'A ball dropped from 20 m',
    text: 'A ball is dropped from rest from a height of 20 m. How long does it take to reach the ground? Use g = 9.8 m/s² and ignore air resistance.',
    accent: 'orange'
  },
  {
    id: 'friction',
    topic: 'Forces',
    label: 'Push, friction, and acceleration',
    text: 'A 5 kg block on a rough horizontal surface is pushed by a horizontal force of 20 N. The coefficient of kinetic friction is 0.2. Find its acceleration. Use g = 9.8 m/s².',
    accent: 'blue'
  },
  {
    id: 'momentum',
    topic: 'Momentum',
    label: 'Two carts stick together',
    text: 'A 2 kg cart moving at 3 m/s collides and sticks to a stationary 1 kg cart. What is their common final velocity?',
    accent: 'green'
  },
  {
    id: 'circuits',
    topic: 'Circuits',
    label: 'Current in series resistors',
    text: 'Two resistors of 4 Ω and 6 Ω are connected in series to a 12 V battery. Find the current in the circuit.',
    accent: 'orange'
  },
  {
    id: 'waves',
    topic: 'Waves',
    label: 'Frequency and wavelength',
    text: 'A wave has a frequency of 5 Hz and a wavelength of 2 m. What is the speed of the wave?',
    accent: 'blue'
  }
];
