import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Design a safer building | Nexora',
  description: 'Plan a new home, shop, school or hospital in India. Check setbacks, floor area, rooms and exits against your city’s rules, and see how it would stand up to flood, wind, earthquake and fire.',
};

export default function DesignLayout({ children }: { children: React.ReactNode }) {
  return children;
}
