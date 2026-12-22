import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Action list | Nexora', description: 'Track disaster fixes for your building with owners, dates and costs.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
