import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'My buildings | Nexora', description: 'Switch between buildings, back up your work or delete it.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
