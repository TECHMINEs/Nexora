import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Your report | Nexora', description: 'A printable disaster readiness report for your building.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
