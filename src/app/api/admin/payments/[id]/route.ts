import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'shop_admin' && user.role !== 'master_admin') {
    return NextResponse.json({ error: 'Forbidden: khusus Pengelola / Master Admin' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const status = String(body?.status || '').trim();
  const admin_note = body?.admin_note ? String(body.admin_note).trim() : null;

  if (status !== 'confirmed' && status !== 'rejected') {
    return NextResponse.json({ error: 'Status harus confirmed atau rejected' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('mitra_payments')
    .update({
      status,
      admin_note,
      confirmed_by: user.id,
      confirmed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, payment: data });
}