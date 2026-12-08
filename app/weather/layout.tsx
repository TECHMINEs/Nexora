import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Live weather watch | Nexora', description: 'This week’s rain and wind, checked against alert limits for Indian cities.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
