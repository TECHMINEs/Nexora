import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Replay a real disaster | Nexora', description: 'Step through a cyclone or gas release and see how a factory should respond.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
