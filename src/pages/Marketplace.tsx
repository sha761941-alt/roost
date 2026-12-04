import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/services/supabase';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { Store, Plus, Search, Clock, CheckCircle, XCircle, ExternalLink } from 'lucide-react';

type Product = {
  id: string; seller_id: string; title: string; description: string; product_type: string;
  price: number; currency: string; preview_url: string | null; status: string; admin_note: string | null; created_at: string;
};
type Earning = { id: string; source: string; gross_amount: number; commission_amount: number; seller_net_amount: number; currency: string; status: string; created_at: string };
const TYPES = [{ value: 'indicator', label: 'Trading Indicator' }, { value: 'mt5_ea', label: 'MT5 Expert Advisor' }, { value: 'course', label: 'Course' }, { value: 'tool', label: 'Trading Tool' }, { value: 'other', label: 'Other' }];

export default function Marketplace() {
  const { user } = useAuth();
  const { isFeatureEnabled, isLoading: settingsLoading } = useSiteSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [mine, setMine] = useState<Product[]>([]);
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', product_type: 'indicator', price: '0', currency: 'USD', preview_url: '' });

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const table = (supabase as any).from('marketplace_products');
    const [publicResult, mineResult, earningsResult] = await Promise.all([
      table.select('*').eq('status', 'approved').order('created_at', { ascending: false }),
      table.select('*').eq('seller_id', user.id).order('created_at', { ascending: false }),
      (supabase as any).from('commission_transactions').select('id,source,gross_amount,commission_amount,seller_net_amount,currency,status,created_at').eq('seller_id', user.id).order('created_at', { ascending: false }).limit(100),
    ]);
    if (publicResult.error) setError('Marketplace database is not ready. Apply the migration from supabase/migrations first.');
    else setProducts(publicResult.data || []);
    if (!mineResult.error) setMine(mineResult.data || []);
    if (!earningsResult.error) setEarnings(earningsResult.data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setSaving(true); setError('');
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) { setError('Enter a valid non-negative price.'); setSaving(false); return; }
    const { error: insertError } = await (supabase as any).from('marketplace_products').insert({
      seller_id: user.id, title: form.title.trim(), description: form.description.trim(),
      product_type: form.product_type, price, currency: form.currency,
      preview_url: form.preview_url.trim() || null, status: 'pending',
    });
    if (insertError) setError(insertError.message);
    else {
      setForm({ title: '', description: '', product_type: 'indicator', price: '0', currency: 'USD', preview_url: '' });
      setShowForm(false); await load();
    }
    setSaving(false);
  };

  if (settingsLoading) return <div className="p-8 text-center">Loading marketplace settings…</div>;
  if (!isFeatureEnabled('marketplace')) return <div className="max-w-3xl mx-auto p-8"><h1 className="text-2xl font-bold">Marketplace is unavailable</h1><p className="mt-2 text-surface-500">The administrator has disabled this module or limited it to Premium members.</p><Link to="/upgrade" className="inline-block mt-4 text-primary-500">View membership</Link></div>;

  const filtered = products.filter(p => `${p.title} ${p.description} ${p.product_type}`.toLowerCase().includes(search.toLowerCase()));
  const statusIcon = (status: string) => status === 'approved' ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : status === 'rejected' ? <XCircle className="w-4 h-4 text-red-500" /> : <Clock className="w-4 h-4 text-amber-500" />;

  return <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div><div className="flex items-center gap-2 text-amber-500"><Store className="w-5 h-5" /><span className="text-sm font-semibold">AHMEDxALGO STORE</span></div><h1 className="text-3xl font-bold mt-2">Trading Marketplace</h1><p className="text-surface-500 mt-1">Discover indicators, MT5 EAs, education and trading tools from creators.</p></div>
      <button onClick={() => setShowForm(v => !v)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-white"><Plus className="w-4 h-4" /> Sell a product</button>
    </div>
    {error && <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {showForm && <form onSubmit={submit} className="rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 p-5 space-y-4">
      <h2 className="text-lg font-semibold">Submit product for review</h2>
      <p className="text-sm text-surface-500">New listings are pending until an administrator approves them. Do not submit account passwords or private credentials.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="text-sm">Product title<input required minLength={3} maxLength={120} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-transparent p-2" /></label>
        <label className="text-sm">Product type<select value={form.product_type} onChange={e => setForm({ ...form, product_type: e.target.value })} className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-transparent p-2">{TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
        <label className="text-sm">Price<input type="number" min="0" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-transparent p-2" /></label>
        <label className="text-sm">Currency<select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-transparent p-2"><option>USD</option><option>PKR</option></select></label>
        <label className="text-sm sm:col-span-2">Preview URL (optional)<input type="url" value={form.preview_url} onChange={e => setForm({ ...form, preview_url: e.target.value })} placeholder="https://" className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-transparent p-2" /></label>
        <label className="text-sm sm:col-span-2">Description<textarea required minLength={20} maxLength={5000} rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-transparent p-2" /></label>
      </div>
      <button disabled={saving} className="rounded-lg bg-primary-600 px-4 py-2 text-white disabled:opacity-50">{saving ? 'Submitting…' : 'Submit for approval'}</button>
    </form>}
    <div className="relative"><Search className="absolute left-3 top-3 w-4 h-4 text-surface-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products…" className="w-full rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 py-2.5 pl-10 pr-3" /></div>
    <section><h2 className="text-xl font-semibold mb-3">Approved products</h2>{loading ? <p className="p-8 text-center text-surface-500">Loading listings…</p> : filtered.length === 0 ? <div className="rounded-xl border border-dashed border-surface-300 p-10 text-center text-surface-500">No approved products yet. Creators can submit the first listing.</div> : <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{filtered.map(p => <article key={p.id} className="rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 p-5 flex flex-col"><div className="text-xs uppercase tracking-wide text-amber-500">{TYPES.find(t => t.value === p.product_type)?.label || p.product_type}</div><h3 className="text-lg font-semibold mt-2">{p.title}</h3><p className="text-sm text-surface-500 mt-2 whitespace-pre-wrap flex-1">{p.description}</p><div className="mt-4 flex items-center justify-between"><strong>{p.currency} {Number(p.price).toFixed(2)}</strong>{p.preview_url && <a href={p.preview_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary-500">Preview <ExternalLink className="w-3 h-3" /></a>}</div></article>)}</div>}</section>
    <section><h2 className="text-xl font-semibold mb-3">Seller earnings & commission</h2>{earnings.length === 0 ? <p className="text-sm text-surface-500">No confirmed sales have been recorded for your seller account yet.</p> : <div className="overflow-x-auto rounded-xl border border-surface-200 dark:border-surface-700"><table className="w-full text-sm text-left"><thead><tr className="border-b text-surface-500"><th className="p-3">Date</th><th className="p-3">Sale</th><th className="p-3">Gross</th><th className="p-3">Platform fee</th><th className="p-3">Your net</th><th className="p-3">Status</th></tr></thead><tbody>{earnings.map(row=><tr key={row.id} className="border-b last:border-0"><td className="p-3 whitespace-nowrap">{new Date(row.created_at).toLocaleDateString()}</td><td className="p-3">{row.source}</td><td className="p-3">{row.currency} {Number(row.gross_amount).toFixed(2)}</td><td className="p-3">{row.currency} {Number(row.commission_amount).toFixed(2)}</td><td className="p-3 font-semibold">{row.currency} {Number(row.seller_net_amount).toFixed(2)}</td><td className="p-3 capitalize">{row.status}</td></tr>)}</tbody></table></div>}</section>
    <section><h2 className="text-xl font-semibold mb-3">Your submissions</h2>{mine.length === 0 ? <p className="text-sm text-surface-500">You have not submitted any products.</p> : <div className="space-y-2">{mine.map(p => <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-surface-200 dark:border-surface-700 p-3"><div><p className="font-medium">{p.title}</p><p className="text-xs text-surface-500">{p.currency} {Number(p.price).toFixed(2)}</p>{p.admin_note && <p className="text-xs text-red-500 mt-1">{p.admin_note}</p>}</div><span className="inline-flex items-center gap-1 text-sm capitalize">{statusIcon(p.status)}{p.status}</span></div>)}</div>}</section>
    <p className="text-xs text-surface-400">Listings are informational only in this release. Checkout, escrow, automatic file delivery and creator payouts are not enabled yet.</p>
  </div>;
}
