import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Check a building | Nexora',
  description: 'Estimate disaster losses, uninsured costs and the fixes that help most, using your own figures.',
};

export default function AssessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
