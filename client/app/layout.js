import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata = {
    title: 'Tathagat Study Centre',
    description: 'Premium Education Platform',
};

import { ThemeProvider } from '@/components/ThemeProvider';

export default function RootLayout({ children }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${inter.variable} font-sans antialiased`} suppressHydrationWarning>
                <ThemeProvider>
                    <Navbar />
                    <main className="pt-24 min-h-screen px-4 md:px-8 max-w-7xl mx-auto">
                        {children}
                    </main>
                </ThemeProvider>
            </body>
        </html>
    );
}
