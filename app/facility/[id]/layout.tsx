import { notFound } from 'next/navigation';
import { isFacilityId, getFacility } from '@/data';
import { FacilityHeader } from '@/components/shell/FacilityHeader';
import type { FacilityId } from '@/lib/types';

export const metadata = { title: 'Worked example | Nexora', description: 'A made-up factory worked through from risk to report.' };

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ id: 'fac-wb-metal' }, { id: 'fac-vz-polymer' }];
}

export default async function FacilityLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isFacilityId(id)) {
    notFound();
  }

  const facility = getFacility(id as FacilityId);

  return (
    <div className="space-y-6">
      <FacilityHeader facility={facility} />
      <div>{children}</div>
    </div>
  );
}
