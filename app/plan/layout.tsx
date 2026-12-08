import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Emergency plan | Nexora', description: 'Make a printable disaster checklist for your factory.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
