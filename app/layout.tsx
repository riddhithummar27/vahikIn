import type { Metadata } from 'next';
import {IBM_Plex_Mono,Inter,Manrope} from 'next/font/google';
import './globals.css';
import './premium.css';
const inter=Inter({subsets:['latin'],variable:'--font-inter',display:'swap'});
const manrope=Manrope({subsets:['latin'],variable:'--font-manrope',display:'swap'});
const plex=IBM_Plex_Mono({subsets:['latin'],weight:['400','500'],variable:'--font-plex',display:'swap'});
export const metadata: Metadata = { title: 'vahikIn — Intelligence in Motion', description: 'A new road to fleet intelligence. Continue to the vahikIn demonstration workspace.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body className={`${inter.variable} ${manrope.variable} ${plex.variable}`} suppressHydrationWarning>{children}</body></html>; }
