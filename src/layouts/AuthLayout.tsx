import { Outlet, useLocation } from 'react-router-dom';
import { Crown, CheckCircle, TrendingUp, ShieldCheck, ChartCandlestick } from 'lucide-react';
import { APP_CONFIG } from '@/config/app';

const premiumBenefits = [
    { text: 'Everything in Free, plus:', bold: true },
    { text: 'Premium market education and analysis', bold: false },
    { text: 'Access to private trader communities', bold: false },
    { text: 'Priority support and exclusive content', bold: false },
    { text: 'Trading tools and member events', bold: false },
];

export default function AuthLayout() {
    const location = useLocation();
    const isMainAuth = ['/login', '/signup'].includes(location.pathname);

    if (!isMainAuth) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-surface-950 via-surface-900 to-surface-950">
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl" />
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl" />
                </div>
                <div className="relative z-10 w-full py-8 px-4"><Outlet /></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col lg:flex-row bg-[#080d18]">
            <div className="hidden lg:flex lg:w-[48%] xl:w-[45%] bg-[#080d18] p-8 xl:p-12 flex-col justify-center relative overflow-hidden border-r border-white/5">
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-24 -right-24 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
                    <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
                    <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)', backgroundSize: '42px 42px' }} />
                </div>
                <div className="relative z-10 max-w-md mx-auto w-full">
                    <div className="flex items-center gap-3 mb-14">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
                            <ChartCandlestick className="w-7 h-7 text-slate-950" />
                        </div>
                        <div>
                            <h2 className="text-xl font-extrabold tracking-wide text-white">{APP_CONFIG.name}</h2>
                            <p className="text-xs tracking-[0.22em] uppercase text-amber-400">Trading ecosystem</p>
                        </div>
                    </div>
                    <div className="mb-8">
                        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 mb-5">
                            <span className="h-2 w-2 rounded-full bg-emerald-400" /> MARKET-FOCUSED COMMUNITY
                        </div>
                        <h1 className="text-4xl xl:text-5xl font-extrabold leading-tight text-white">Trade smarter.<br /><span className="text-amber-400">Grow together.</span></h1>
                        <p className="mt-5 text-base leading-7 text-slate-400">{APP_CONFIG.description}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-8">
                        {[
                            { icon: TrendingUp, title: 'Market Analysis', copy: 'Ideas and chart breakdowns' },
                            { icon: ShieldCheck, title: 'Risk First', copy: 'Learn disciplined trading' },
                        ].map((item) => (
                            <div key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                                <item.icon className="w-5 h-5 text-amber-400 mb-3" />
                                <p className="text-sm font-semibold text-white">{item.title}</p>
                                <p className="text-xs text-slate-400 mt-1">{item.copy}</p>
                            </div>
                        ))}
                    </div>
                    {APP_CONFIG.features.stripe && (
                        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
                            <div className="flex items-center gap-2 text-amber-300 font-bold mb-3"><Crown className="w-5 h-5" /> Premium access</div>
                            <ul className="space-y-2">
                                {premiumBenefits.map((benefit, index) => (
                                    <li key={index} className="flex items-center gap-2 text-sm text-slate-300">
                                        <CheckCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                                        <span className={benefit.bold ? 'font-semibold' : ''}>{benefit.text}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <p className="mt-8 text-xs text-slate-500">Trading involves risk. Educational content and community ideas are not guaranteed financial returns.</p>
                </div>
            </div>
            <div className="flex-1 flex items-center justify-center px-5 py-8 sm:px-8 bg-[#0b1220] min-h-screen lg:min-h-0 overflow-y-auto">
                <div className="w-full max-w-[420px] lg:max-w-md"><Outlet /></div>
            </div>
        </div>
    );
}
