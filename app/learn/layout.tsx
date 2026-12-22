import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Practise and learn | Nexora',
  description: 'Disaster drills, a spot-the-danger exercise, a replay of real disasters, and a worked example.',
};

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return children;
}
