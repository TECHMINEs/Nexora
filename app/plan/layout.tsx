import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Emergency plan | Nexora', description: 'Make a printable disaster checklist for your building.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
