import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Factories and backup | Nexora', description: 'Switch between factories, back up your work or delete it.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
