import type { JSX } from 'react';
import React from 'react';

/**
 * A plain link, because the router would ask GitHub Pages for /Nexora.txt. That file sits
 * outside this site, so every page would log a 404 and home would load late.
 */
export function HomeLink(props: React.ComponentPropsWithoutRef<'a'>): JSX.Element {
  return <a {...props} href="/Nexora/" />;
}
