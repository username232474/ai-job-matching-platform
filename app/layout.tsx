import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { ReduxProvider } from '@/components/providers/ReduxProvider';
import { MuiThemeProvider } from '@/components/providers/MuiThemeProvider';
import { MuiRegistry } from '@/components/providers/MuiRegistry';
import { PostHogProvider } from '@/components/providers/PostHogProvider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'AI-Powered Job Matching Platform',
  description: 'Find your perfect job match with AI-powered semantic matching and skill gap analysis.',
  keywords: 'job matching, AI recruitment, career platform, job search',
  authors: [{ name: 'AI Job Match' }],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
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
                <PostHogProvider>
                  {children}
                </PostHogProvider>
              </AuthProvider>
            </MuiThemeProvider>
          </MuiRegistry>
        </ReduxProvider>
      </body>
    </html>
  );
}
