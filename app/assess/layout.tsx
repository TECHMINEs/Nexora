import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Assess your factory | Nexora',
  description: 'Estimate disaster losses, uninsured costs and the fixes that help most, using your own figures.',
};

export default function AssessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
