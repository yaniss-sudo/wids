import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { supabaseAdmin } from './supabase';

export async function authenticateNode(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return null;

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const { data: node, error } = await supabaseAdmin
    .from('nodes')
    .select('*')
    .eq('token_hash', tokenHash)
    .eq('is_active', true)
    .single();

  if (error || !node) return null;

  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';

  await supabaseAdmin
    .from('nodes')
    .update({ last_seen_at: new Date().toISOString(), last_ip: clientIp })
    .eq('id', node.id);

  return node;
}