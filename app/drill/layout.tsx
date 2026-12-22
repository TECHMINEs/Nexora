import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Disaster drill | Nexora', description: 'Spend a budget protecting a building, then face a random disaster.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
