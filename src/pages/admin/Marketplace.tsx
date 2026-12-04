import { useCallback, useEffect, useState } from 'react';
import { Check, X, RefreshCw, Store } from 'lucide-react';
import { supabase } from '@/services/supabase';

type Product = { id: string; title: string; description: string; product_type: string; price: number; currency: string; status: string; seller_id: string; created_at: string; admin_note: string | null };
export default function AdminMarketplace() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await (supabase as any).from('marketplace_products').select('*').order('created_at', { ascending: false });
    if (queryError) setError(queryError.message); else setItems(data || []);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  const moderate = async (item: Product, status: 'approved' | 'rejected') => {
    setBusy(item.id); setError('');
    const { error: updateError } = await (supabase as any).from('marketplace_products').update({ status, updated_at: new Date().toISOString() }).eq('id', item.id);
    if (updateError) setError(updateError.message); else await load();
    setBusy(null);
  };
  return <div className="space-y-6">
    <div className="flex items-center justify-between"><div><div className="flex items-center gap-2 text-amber-500"><Store className="w-5 h-5" /><span className="text-sm font-semibold">AHMEDxALGO</span></div><h1 className="text-2xl font-bold mt-2">Marketplace Review</h1><p className="text-sm text-surface-500">Approve or reject creator product submissions.</p></div><button onClick={load} className="p-2 rounded-lg border"><RefreshCw className="w-4 h-4" /></button></div>
    {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    {loading ? <p className="p-8 text-center">Loading products…</p> : items.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-surface-500">No submissions yet.</p> : <div className="space-y-3">{items.map(item => <article key={item.id} className="rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 p-4"><div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3"><div className="min-w-0"><div className="flex gap-2 items-center"><h2 className="font-semibold">{item.title}</h2><span className="text-xs rounded-full bg-surface-100 dark:bg-surface-800 px-2 py-1 capitalize">{item.status}</span></div><p className="text-xs text-surface-500 mt-1">{item.product_type} · {item.currency} {Number(item.price).toFixed(2)} · Seller {item.seller_id}</p><p className="text-sm whitespace-pre-wrap mt-3">{item.description}</p></div>{item.status === 'pending' && <div className="flex gap-2 shrink-0"><button disabled={busy === item.id} onClick={() => moderate(item, 'approved')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-white text-sm disabled:opacity-50"><Check className="w-4 h-4" />Approve</button><button disabled={busy === item.id} onClick={() => moderate(item, 'rejected')} className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-white text-sm disabled:opacity-50"><X className="w-4 h-4" />Reject</button></div>}</div></article>)}</div>}
  </div>;
}
