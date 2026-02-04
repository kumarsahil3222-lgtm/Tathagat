"use client";
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, PlusCircle, ClipboardList, Users, Settings, BookCheck, X, FileText } from 'lucide-react';

export default function AdminSidebar({ isOpen, onClose }) {
    const pathname = usePathname();

    // Auto-close sidebar on route change
    useEffect(() => {
        if (isOpen && onClose) {
            onClose();
        }
    }, [pathname]);

    const links = [
        { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
        { name: 'Manage Quizzes', href: '/admin/quizzes', icon: FileText },
        { name: 'Create Quiz', href: '/admin/create-quiz', icon: PlusCircle },
        { name: 'Evaluation', href: '/admin/evaluation', icon: BookCheck },
        { name: 'Results History', href: '/admin/results', icon: ClipboardList },
        { name: 'Students', href: '/admin/students', icon: Users },
        { name: 'Settings', href: '/admin/settings', icon: Settings },
    ];

    return (
        <>
            {/* Overlay (All Screens) */}
            {isOpen && (
                <div onClick={onClose} className="fixed inset-0 bg-black/50 z-40 animate-fade-in" />
            )}

            <aside className={`${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 flex flex-col w-64 h-screen fixed top-0 left-0 bg-surface border-r border-white/10 pt-24 px-4 z-50 shadow-2xl`}>
                <button
                    onClick={onClose}
                    className="absolute top-6 right-4 text-gray-400 hover:text-white"
                >
                    <X className="w-6 h-6" />
                </button>
                <div className="space-y-2">
                    {links.map((link) => {
                        const isActive = pathname === link.href;
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${isActive ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                            >
                                <link.icon className="w-5 h-5" />
                                <span className="font-medium">{link.name}</span>
                            </Link>
                        )
                    })}
                </div>

                <div className="mt-auto mb-8 p-4 glass rounded-xl mx-2">
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-2">System Status</p>
                    <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        <span className="text-sm text-green-400">Online</span>
                    </div>
                </div>
            </aside>
        </>
    );
}
