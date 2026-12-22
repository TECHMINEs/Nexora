import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'How one failure spreads | Nexora', description: 'Break one thing in a building and watch the damage spread.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
