import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { MuiRegistry } from '@/components/providers/MuiRegistry';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AI-Powered Job Matching Platform',
  description: 'Find your perfect job match with AI',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <MuiRegistry>
          <AuthProvider>
            {children}
          </AuthProvider>
        </MuiRegistry>
      </body>
    </html>
  );
}
