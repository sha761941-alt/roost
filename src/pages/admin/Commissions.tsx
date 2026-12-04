import { useCallback, useEffect, useState } from 'react';
import { Percent, Plus, RefreshCw, Trash2, Wallet, Coins } from 'lucide-react';
import { supabase } from '@/services/supabase';

type Rule = { id: string; scope_type: 'global'|'category'|'seller'|'product'; scope_id: string|null; commission_percent: number; fixed_fee: number; currency: 'USD'|'PKR'; is_active: boolean; description: string };
type Transaction = { id: string; external_reference: string; source: string; seller_id: string|null; gross_amount: number; commission_percent: number; commission_amount: number; seller_net_amount: number; currency: string; status: string; created_at: string };
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const emptyForm = { scopeType: 'global', scopeId: '', commissionPercent: '10', fixedFee: '0', currency: 'USD', description: '', isActive: true };

async function api(path: string, init?: RequestInit) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');
  const response = await fetch(`${API_URL}/api/commissions${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`, ...(init?.headers || {}) },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Commission request failed');
  return body;
}

export default function AdminCommissions() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string|null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const data = await api(''); setRules(data.rules); setTransactions(data.transactions); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load commission settings'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await api('/rules', { method: 'POST', body: JSON.stringify({
        id: editingId || undefined, scopeType: form.scopeType, scopeId: form.scopeId || null,
        commissionPercent: Number(form.commissionPercent), fixedFee: Number(form.fixedFee),
        currency: form.currency, description: form.description, isActive: form.isActive,
      }) });
      setForm(emptyForm); setEditingId(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save rule'); }
    finally { setSaving(false); }
  };
  const edit = (rule: Rule) => {
    setEditingId(rule.id);
    setForm({ scopeType: rule.scope_type, scopeId: rule.scope_id || '', commissionPercent: String(rule.commission_percent), fixedFee: String(rule.fixed_fee), currency: rule.currency, description: rule.description || '', isActive: rule.is_active });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async (id: string) => {
    if (!window.confirm('Delete this commission rule? Existing transaction records will remain unchanged.')) return;
    try { await api(`/rules/${id}`, { method: 'DELETE' }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not delete rule'); }
  };
  const money = (value: number, currency: string) => `${currency} ${Number(value).toFixed(2)}`;
  const totalsByCurrency = transactions.reduce<Record<string, number>>((totals, row) => ({ ...totals, [row.currency]: (totals[row.currency] || 0) + Number(row.commission_amount || 0) }), {});

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2 text-amber-500"><Percent className="w-5 h-5"/><span className="text-sm font-semibold">AHMEDxALGO REVENUE CONTROL</span></div><h1 className="text-2xl font-bold mt-2">Commission Management</h1><p className="text-sm text-surface-500 mt-1">Set platform fees across seller transactions and review the commission ledger.</p></div><button onClick={load} className="inline-flex items-center gap-2 border rounded-lg px-3 py-2"><RefreshCw className="w-4 h-4"/>Refresh</button></div>
    {error && <div role="alert" className="rounded-lg border border-red-300 bg-red-50 text-red-700 p-3 text-sm">{error}</div>}
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="card p-4"><div className="flex items-center gap-2 text-surface-500"><Wallet className="w-4 h-4"/>Ledger entries</div><p className="text-2xl font-bold mt-2">{transactions.length}</p></div>
      <div className="card p-4"><div className="flex items-center gap-2 text-surface-500"><Coins className="w-4 h-4"/>Recorded commission</div><p className="text-xl font-bold mt-2">{Object.keys(totalsByCurrency).length ? Object.entries(totalsByCurrency).map(([currency, amount]) => `${currency} ${amount.toFixed(2)}`).join(' · ') : '—'}</p></div>
    </div>
    <form onSubmit={save} className="card p-5 space-y-4">
      <div className="flex items-center justify-between"><h2 className="font-semibold">{editingId ? 'Edit commission rule' : 'Add commission rule'}</h2>{editingId && <button type="button" onClick={() => {setEditingId(null);setForm(emptyForm);}} className="text-sm text-primary-500">Cancel edit</button>}</div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <label className="text-sm">Apply to<select value={form.scopeType} onChange={e=>setForm({...form,scopeType:e.target.value})} className="mt-1 w-full rounded-lg border bg-transparent p-2"><option value="global">All platform sales (default)</option><option value="category">Product category</option><option value="seller">Specific seller</option><option value="product">Specific product</option></select></label>
        {form.scopeType !== 'global' && <label className="text-sm">Scope ID / category key<input required value={form.scopeId} onChange={e=>setForm({...form,scopeId:e.target.value})} placeholder={form.scopeType === 'seller' ? 'Seller profile UUID' : form.scopeType === 'product' ? 'Product UUID' : 'e.g. indicator'} className="mt-1 w-full rounded-lg border bg-transparent p-2"/></label>}
        <label className="text-sm">Commission (%)<input required type="number" min="0" max="100" step="0.01" value={form.commissionPercent} onChange={e=>setForm({...form,commissionPercent:e.target.value})} className="mt-1 w-full rounded-lg border bg-transparent p-2"/></label>
        <label className="text-sm">Fixed fee<input required type="number" min="0" step="0.01" value={form.fixedFee} onChange={e=>setForm({...form,fixedFee:e.target.value})} className="mt-1 w-full rounded-lg border bg-transparent p-2"/></label>
        <label className="text-sm">Fee currency<select value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})} className="mt-1 w-full rounded-lg border bg-transparent p-2"><option>USD</option><option>PKR</option></select></label>
        <label className="text-sm sm:col-span-2">Admin note<input maxLength={240} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className="mt-1 w-full rounded-lg border bg-transparent p-2"/></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Rule active</label>
      </div>
      <p className="text-xs text-surface-500">Priority: Product → Seller → Category → Global. A 0% rule removes percentage commission for that scope. Existing ledger entries are not recalculated.</p>
      <button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-white disabled:opacity-50"><Plus className="w-4 h-4"/>{saving ? 'Saving…' : editingId ? 'Update rule' : 'Save rule'}</button>
    </form>
    <section className="card p-5"><h2 className="font-semibold mb-3">Active and saved rules</h2>{loading ? <p>Loading…</p> : rules.length === 0 ? <p className="text-sm text-surface-500">No commission rules yet. Add a global rule to define the platform default.</p> : <div className="space-y-2">{rules.map(rule=><div key={rule.id} className="flex flex-wrap items-center justify-between gap-3 border rounded-lg p-3"><div><p className="font-medium capitalize">{rule.scope_type}{rule.scope_id ? ` · ${rule.scope_id}` : ' · all sales'}</p><p className="text-sm text-surface-500">{rule.commission_percent}% + {money(Number(rule.fixed_fee),rule.currency)} · {rule.description || 'No note'} · {rule.is_active ? 'Active' : 'Disabled'}</p></div><div className="flex gap-2"><button onClick={()=>edit(rule)} className="text-sm text-primary-500">Edit</button><button onClick={()=>remove(rule.id)} aria-label="Delete commission rule" className="text-red-500 p-1"><Trash2 className="w-4 h-4"/></button></div></div>)}</div>}</section>
    <section className="card p-5"><h2 className="font-semibold mb-3">Commission transaction ledger</h2>{transactions.length===0 ? <p className="text-sm text-surface-500">No confirmed seller transactions have been recorded yet.</p> : <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr className="border-b text-surface-500"><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Source / Reference</th><th className="py-2 pr-3">Gross</th><th className="py-2 pr-3">Rate</th><th className="py-2 pr-3">Commission</th><th className="py-2 pr-3">Seller net</th><th className="py-2">Status</th></tr></thead><tbody>{transactions.map(row=><tr key={row.id} className="border-b last:border-0"><td className="py-2 pr-3 whitespace-nowrap">{new Date(row.created_at).toLocaleDateString()}</td><td className="py-2 pr-3"><div>{row.source}</div><div className="text-xs text-surface-400">{row.external_reference}</div></td><td className="py-2 pr-3">{money(row.gross_amount,row.currency)}</td><td className="py-2 pr-3">{row.commission_percent}%</td><td className="py-2 pr-3">{money(row.commission_amount,row.currency)}</td><td className="py-2 pr-3">{money(row.seller_net_amount,row.currency)}</td><td className="py-2 capitalize">{row.status}</td></tr>)}</tbody></table></div>}</section>
    <p className="text-xs text-surface-500">The commission engine records fees only when a trusted payment integration calls the server ledger service after payment confirmation. The current Marketplace has no checkout provider wired yet, so this page configures rules and displays ledger records but does not collect money by itself.</p>
  </div>;
}
