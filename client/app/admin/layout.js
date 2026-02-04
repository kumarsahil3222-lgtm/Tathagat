"use client";
import { useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { Menu } from 'lucide-react';

export default function AdminLayout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="flex min-h-screen relative">
            <button
                onClick={() => setSidebarOpen(true)}
                className="fixed top-24 left-4 z-30 bg-primary/90 backdrop-blur p-2 rounded-full shadow-lg text-white border border-white/10"
            >
                <Menu className="w-5 h-5" />
            </button>

            <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            <div className="flex-1 p-4 md:p-10 animate-fade-in w-full overflow-hidden pt-16 md:pt-10">
                {children}
            </div>
        </div>
    );
}
