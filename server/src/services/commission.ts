import { supabaseAdmin } from '../lib/supabase.js';

export type CommissionScope = 'global' | 'category' | 'seller' | 'product';
export interface CommissionQuote {
  ruleId: string | null;
  percentage: number;
  fixedFee: number;
  currency: 'USD' | 'PKR';
  grossAmount: number;
  commissionAmount: number;
  sellerNetAmount: number;
}

export async function calculateCommission(input: {
  grossAmount: number;
  currency: 'USD' | 'PKR';
  sellerId?: string | null;
  productId?: string | null;
  category?: string | null;
}): Promise<CommissionQuote> {
  if (!Number.isFinite(input.grossAmount) || input.grossAmount < 0) {
    throw new Error('grossAmount must be a non-negative finite number');
  }
  const candidates: Array<{ scope_type: CommissionScope; scope_id: string | null }> = [];
  if (input.productId) candidates.push({ scope_type: 'product', scope_id: input.productId });
  if (input.sellerId) candidates.push({ scope_type: 'seller', scope_id: input.sellerId });
  if (input.category) candidates.push({ scope_type: 'category', scope_id: input.category });
  candidates.push({ scope_type: 'global', scope_id: null });

  const { data, error } = await supabaseAdmin.from('commission_rules')
    .select('id,scope_type,scope_id,commission_percent,fixed_fee,currency,is_active')
    .eq('is_active', true)
    .in('scope_type', candidates.map(item => item.scope_type));
  if (error) throw new Error(`Commission rules lookup failed: ${error.message}`);

  const rank: Record<CommissionScope, number> = { product: 0, seller: 1, category: 2, global: 3 };
  const rule = (data || [])
    .filter(row => candidates.some(candidate => candidate.scope_type === row.scope_type && candidate.scope_id === row.scope_id))
    .sort((a, b) => rank[a.scope_type as CommissionScope] - rank[b.scope_type as CommissionScope])[0];

  const percentage = Number(rule?.commission_percent ?? 0);
  const fixedFee = rule && rule.currency === input.currency ? Number(rule.fixed_fee) : 0;
  const commissionAmount = Math.min(input.grossAmount, Math.max(0, Math.round((input.grossAmount * percentage / 100 + fixedFee) * 100) / 100));
  return {
    ruleId: rule?.id ?? null,
    percentage,
    fixedFee,
    currency: input.currency,
    grossAmount: Math.round(input.grossAmount * 100) / 100,
    commissionAmount,
    sellerNetAmount: Math.round((input.grossAmount - commissionAmount) * 100) / 100,
  };
}

/** Call only after a payment provider confirms a captured/settled payment. */
export async function recordCommissionTransaction(input: {
  externalReference: string;
  source: string;
  sellerId: string;
  buyerId?: string | null;
  productId?: string | null;
  category?: string | null;
  grossAmount: number;
  currency: 'USD' | 'PKR';
  metadata?: Record<string, unknown>;
}) {
  if (!input.externalReference.trim() || !input.source.trim() || !input.sellerId) {
    throw new Error('externalReference, source and sellerId are required');
  }
  const quote = await calculateCommission(input);
  const { data: existing, error: existingError } = await supabaseAdmin.from('commission_transactions')
    .select('*').eq('external_reference', input.externalReference).maybeSingle();
  if (existingError) throw new Error(`Commission idempotency lookup failed: ${existingError.message}`);
  if (existing) return existing;

  const { data, error } = await supabaseAdmin.from('commission_transactions').insert({
    external_reference: input.externalReference,
    source: input.source,
    seller_id: input.sellerId,
    buyer_id: input.buyerId ?? null,
    product_id: input.productId ?? null,
    gross_amount: quote.grossAmount,
    commission_percent: quote.percentage,
    fixed_fee: quote.fixedFee,
    commission_amount: quote.commissionAmount,
    seller_net_amount: quote.sellerNetAmount,
    currency: input.currency,
    rule_id: quote.ruleId,
    status: 'pending',
    metadata: input.metadata ?? {},
    updated_at: new Date().toISOString(),
  }).select('*').single();
  if (error) throw new Error(`Commission ledger write failed: ${error.message}`);
  return data;
}
