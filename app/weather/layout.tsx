import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Weather watch | Nexora', description: 'Seven-day rain and wind check for any town in India.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
