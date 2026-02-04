"use client";
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
    const router = useRouter();
    const pathname = usePathname();
    const [user, setUser] = useState(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');
        if (token && userData) {
            setUser(JSON.parse(userData));
        }
    }, [pathname]);

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        router.push('/login');
    };

    if (!mounted) return null;

    return (
        <nav className="fixed top-0 w-full z-50 glass px-6 py-4 flex justify-between items-center bg-background/80 backdrop-blur-md border-b border-surface/10">
            <Link href="/" className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
                Tathagat
            </Link>
            <div className="flex items-center space-x-6 text-sm font-medium">
                <ThemeToggle />
                {user ? (
                    <>
                        <span className="hidden lg:inline text-gray-500 dark:text-gray-400 truncate max-w-[200px]">Welcome, {user.name || user.email}</span>
                        <Link href={user.role === 'admin' ? '/admin' : '/dashboard'} className="hover:text-primary transition-colors">
                            Dashboard
                        </Link>
                        {user.role !== 'admin' && (
                            <Link href="/profile" className="hover:text-primary transition-colors">
                                Profile
                            </Link>
                        )}
                        <button onClick={logout} className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-full text-white transition-all transform hover:scale-105">
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link href="/login" className="hover:text-primary transition-colors">Login</Link>
                        <Link href="/signup" className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 px-5 py-2.5 rounded-full text-white transition-all transform hover:scale-105 shadow-lg shadow-primary/25">
                            Join Now
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
}
