import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase.js';

export const commissionApiRouter = Router();

async function requireAdmin(req: Request, res: Response, next: () => void) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' });
  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(header.slice(7));
    if (error || !user) return res.status(401).json({ error: 'Invalid session' });
    const { data: profile, error: profileError } = await supabaseAdmin.from('profiles').select('role').eq('id', user.id).single();
    if (profileError || !profile || !['admin', 'superadmin'].includes(profile.role)) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    (req as Request & { adminUserId?: string }).adminUserId = user.id;
    next();
  } catch {
    return res.status(500).json({ error: 'Unable to verify admin access' });
  }
}
commissionApiRouter.use(requireAdmin);

commissionApiRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const [rules, transactions] = await Promise.all([
      supabaseAdmin.from('commission_rules').select('*').order('created_at', { ascending: false }),
      supabaseAdmin.from('commission_transactions').select('*').order('created_at', { ascending: false }).limit(250),
    ]);
    if (rules.error) throw rules.error;
    if (transactions.error) throw transactions.error;
    res.json({ rules: rules.data || [], transactions: transactions.data || [] });
  } catch (error) {
    console.error('Commission dashboard load failed:', error);
    res.status(500).json({ error: 'Failed to load commission data. Apply the commission migration first.' });
  }
});

commissionApiRouter.post('/rules', async (req: Request, res: Response) => {
  const { id, scopeType, scopeId, commissionPercent, fixedFee, currency, isActive, description } = req.body || {};
  if (!['global', 'category', 'seller', 'product'].includes(scopeType)) return res.status(400).json({ error: 'Invalid commission scope' });
  if (scopeType === 'global' ? scopeId != null && scopeId !== '' : typeof scopeId !== 'string' || !scopeId.trim()) {
    return res.status(400).json({ error: 'A scope ID is required except for the global rule' });
  }
  const percent = Number(commissionPercent);
  const fee = Number(fixedFee ?? 0);
  if (!Number.isFinite(percent) || percent < 0 || percent > 100 || !Number.isFinite(fee) || fee < 0) {
    return res.status(400).json({ error: 'Commission must be 0–100% and fixed fee cannot be negative' });
  }
  if (!['USD', 'PKR'].includes(currency)) return res.status(400).json({ error: 'Currency must be USD or PKR' });
  try {
    const payload = {
      scope_type: scopeType,
      scope_id: scopeType === 'global' ? null : scopeId.trim(),
      commission_percent: percent,
      fixed_fee: fee,
      currency,
      is_active: isActive !== false,
      description: String(description || '').slice(0, 240),
      created_by: (req as Request & { adminUserId?: string }).adminUserId,
      updated_at: new Date().toISOString(),
    };
    let saved;
    if (id) {
      const { data, error } = await supabaseAdmin.from('commission_rules').update(payload).eq('id', id).select('*').single();
      if (error) throw error;
      saved = data;
    } else {
      let existingQuery = supabaseAdmin.from('commission_rules').select('id').eq('scope_type', scopeType);
      existingQuery = scopeType === 'global' ? existingQuery.is('scope_id', null) : existingQuery.eq('scope_id', scopeId.trim());
      const { data: existing, error: lookupError } = await existingQuery.maybeSingle();
      if (lookupError) throw lookupError;
      const query = existing
        ? supabaseAdmin.from('commission_rules').update(payload).eq('id', existing.id)
        : supabaseAdmin.from('commission_rules').insert(payload);
      const { data, error } = await query.select('*').single();
      if (error) throw error;
      saved = data;
    }
    res.json({ rule: saved });
  } catch (error) {
    console.error('Commission rule save failed:', error);
    res.status(500).json({ error: 'Failed to save commission rule' });
  }
});

commissionApiRouter.delete('/rules/:id', async (req: Request, res: Response) => {
  try {
    const { error } = await supabaseAdmin.from('commission_rules').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    console.error('Commission rule delete failed:', error);
    res.status(500).json({ error: 'Failed to delete commission rule' });
  }
});
