import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { ReduxProvider } from '@/components/providers/ReduxProvider';
import { MuiThemeProvider } from '@/components/providers/MuiThemeProvider';
import { MuiRegistry } from '@/components/providers/MuiRegistry';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'TalentIQ — AI Employment Intelligence',
  description:
    'Enterprise AI recruitment: semantic job matching, explainable recommendations, skill gap analysis, and hiring analytics.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} ${inter.variable}`}>
        <ReduxProvider>
          <MuiRegistry>
            <MuiThemeProvider>
              <AuthProvider>
                {children}
              </AuthProvider>
            </MuiThemeProvider>
          </MuiRegistry>
        </ReduxProvider>
      </body>
    </html>
  );
}
