import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Building rules by city | Nexora',
  description: 'Look up setbacks, floor area ratio, height and safety rules for Indian cities, with the clause and source for each figure.',
};

export default function RulesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
