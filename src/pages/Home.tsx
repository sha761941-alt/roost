import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { APP_CONFIG } from '@/config/app';
import { useLiveStatus } from '@/hooks';
import { getMembersCount, getOnlineUsersCount } from '@/services/profile';
import { PostFeed } from '@/components/feed';
import { LeaderboardCard } from '@/components/leaderboard';
import { CommunityMembersWidget } from '@/components/members/CommunityMembersWidget';
import { AnnouncementBanner } from '@/components/admin';
import { Users, Radio, TrendingUp, CandlestickChart, Newspaper, GraduationCap } from 'lucide-react';

const markets = [
    { symbol: 'XAUUSD', name: 'Gold', detail: 'Forex · Metals' },
    { symbol: 'EURUSD', name: 'Euro / US Dollar', detail: 'Forex' },
    { symbol: 'BTCUSD', name: 'Bitcoin', detail: 'Crypto' },
    { symbol: 'NAS100', name: 'Nasdaq 100', detail: 'Indices' },
];

export default function Home() {
    const { profile } = useAuth();
    const { isLive, session: liveSession } = useLiveStatus();
    const [membersCount, setMembersCount] = useState(0);
    const [onlineCount, setOnlineCount] = useState(0);

    const fetchCounts = useCallback(async () => {
        try {
            const [members, online] = await Promise.all([getMembersCount(), getOnlineUsersCount()]);
            setMembersCount(members);
            setOnlineCount(online);
        } catch (error) {
            console.error('Error fetching counts:', error);
        }
    }, []);

    useEffect(() => {
        fetchCounts();
        const interval = setInterval(fetchCounts, 30000);
        return () => clearInterval(interval);
    }, [fetchCounts]);

    return (
        <>
            <div className={`hidden lg:block fixed ${APP_CONFIG.demo.enabled ? 'top-28 h-[calc(100vh-7rem)]' : 'top-16 h-[calc(100vh-4rem)]'} right-0 w-80 overflow-y-auto scrollbar-thin p-4 space-y-6 bg-[#0b1220] border-l border-white/5`}>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <h2 className="font-semibold text-white mb-3">Trading community</h2>
                    <p className="text-slate-400 text-sm mb-4">{APP_CONFIG.description}</p>
                    <div className="flex items-center gap-5 text-xs">
                        <span className="flex items-center gap-2 text-slate-400"><Users className="w-4 h-4" />{membersCount} Members</span>
                        <span className="flex items-center gap-2 text-slate-400"><span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />{onlineCount} Online</span>
                    </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <h3 className="text-sm font-semibold text-white mb-3">Market watchlist</h3>
                    <div className="space-y-3">
                        {markets.map((market) => (
                            <div key={market.symbol} className="flex items-center justify-between gap-2 border-b border-white/5 pb-3 last:border-0 last:pb-0">
                                <div><p className="text-sm font-semibold text-slate-100">{market.symbol}</p><p className="text-xs text-slate-500">{market.name}</p></div>
                                <span className="text-[10px] uppercase tracking-wider text-amber-400">{market.detail}</span>
                            </div>
                        ))}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-3">Watchlist symbols only · live prices not connected</p>
                </div>
                <LeaderboardCard period={30} limit={10} title="Top Traders" />
                <CommunityMembersWidget />
            </div>
            <div className="lg:mr-80">
                <AnnouncementBanner />
                {isLive && liveSession && (
                    <Link to="/live" className="block mx-4 sm:mx-6 lg:mx-8 mt-4 p-4 rounded-xl bg-gradient-to-r from-red-600 to-red-500 text-white hover:from-red-700 hover:to-red-600 transition-all shadow-lg shadow-red-500/20">
                        <div className="flex items-center gap-3">
                            <div className="flex-shrink-0 p-2 bg-white/20 rounded-lg"><Radio className="w-5 h-5" /></div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2"><span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span></span><span className="text-sm font-bold uppercase tracking-wide">Live Now</span></div>
                                <p className="text-sm text-white/90 font-medium truncate mt-0.5">{liveSession.title}</p>
                            </div>
                            <span className="flex-shrink-0 px-3 py-1.5 bg-white text-red-600 text-sm font-semibold rounded-lg">Join</span>
                        </div>
                    </Link>
                )}
                <div className="py-6 px-4 sm:px-6 lg:px-8 space-y-6">
                    <section className="relative overflow-hidden rounded-3xl border border-amber-400/15 bg-gradient-to-br from-[#111d30] via-[#101827] to-[#0b1220] p-6 sm:p-8">
                        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
                        <div className="relative">
                            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-amber-400 uppercase mb-4"><CandlestickChart className="w-4 h-4" /> AHMEDxALGO · Trading hub</div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Welcome back, {profile?.display_name || 'Trader'}.</h1>
                            <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-400">Your space for market analysis, trading education, signals, and conversations with traders.</p>
                            <div className="mt-6 flex flex-wrap gap-3">
                                <a href="#trader-feed" className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"><TrendingUp className="w-4 h-4" /> Explore analysis</a>
                                <a href="#trader-feed" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10"><Newspaper className="w-4 h-4" /> Market discussions</a>
                            </div>
                        </div>
                    </section>
                    <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                            { icon: TrendingUp, title: 'Signals & Setups', copy: 'Share trade ideas with entry, stop-loss and targets.' },
                            { icon: GraduationCap, title: 'Trading Education', copy: 'Learn strategies, execution and risk management.' },
                            { icon: Users, title: 'Trader Community', copy: 'Connect, discuss and grow with other traders.' },
                        ].map((item) => (
                            <div key={item.title} className="rounded-2xl border border-white/10 bg-[#0f1726] p-4">
                                <item.icon className="w-5 h-5 text-amber-400 mb-3" />
                                <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                                <p className="mt-1 text-xs leading-5 text-slate-400">{item.copy}</p>
                            </div>
                        ))}
                    </section>
                    <div id="trader-feed" className="rounded-2xl border border-white/10 bg-[#0f1726] p-4 sm:p-5">
                        <h2 className="text-base font-bold text-white">Trader feed</h2>
                        <p className="text-xs text-slate-400 mt-1">Market views, chart analysis and community posts</p>
                    </div>
                    <PostFeed feedMode="home" />
                    <p className="text-center text-[11px] text-slate-500">Trading involves risk. Community posts are opinions, not guaranteed results or financial advice.</p>
                </div>
            </div>
        </>
    );
}
