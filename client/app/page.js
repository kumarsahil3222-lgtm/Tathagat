import Link from 'next/link';
import { ArrowRight, BookOpen, Trophy, Users } from 'lucide-react';

export default function Home() {
    return (
        <div className="space-y-24 pb-20">
            {/* Hero */}
            <section className="relative py-20 lg:py-32 flex flex-col items-center text-center space-y-8">
                <div className="absolute inset-0 -z-10 bg-gradient-to-b from-primary/10 via-transparent to-transparent opacity-50 blur-3xl pointer-events-none" />
                <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight">
                    Master Your <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary via-secondary to-accent">Future</span>
                </h1>
                <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
                    Tathagat Study Centre offers world-class coaching and assessment for Class 9-12.
                    Unlock your potential with our advanced learning platform.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
                    <Link href="/signup" className="flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90 px-8 py-4 rounded-full text-lg font-semibold transition-all transform hover:scale-105 shadow-xl shadow-primary/25">
                        Start Learning <ArrowRight className="w-5 h-5" />
                    </Link>
                    <Link href="/login" className="flex items-center justify-center px-8 py-4 rounded-full text-lg font-semibold border border-white/10 hover:bg-white/5 transition-all">
                        Student Login
                    </Link>
                </div>
            </section>

            {/* Features */}
            <section className="grid md:grid-cols-3 gap-8">
                {[
                    { icon: BookOpen, title: "Expert Material", desc: "Curated by top educators for comprehensive coverage." },
                    { icon: Trophy, title: "Competitive Edge", desc: "Regular quizzes and competitive leaderboards." },
                    { icon: Users, title: "Batch Learning", desc: "Dedicated batches for Class 9, 10, 11, and 12." }
                ].map((feat, i) => (
                    <div key={i} className="glass p-8 rounded-2xl space-y-4 hover:border-primary/50 transition-colors group">
                        <feat.icon className="w-12 h-12 text-secondary group-hover:scale-110 transition-transform" />
                        <h3 className="text-2xl font-bold">{feat.title}</h3>
                        <p className="text-gray-600 dark:text-gray-400">{feat.desc}</p>
                    </div>
                ))}
            </section>
        </div>
    );
}
