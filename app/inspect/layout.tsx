import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Spot the danger | Nexora', description: 'Find eight hidden dangers in a building before time runs out.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
