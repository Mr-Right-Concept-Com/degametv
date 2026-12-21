import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { usePageTitle } from '@/hooks/usePageTitle';
import { toast } from 'sonner';
import type { SupabaseClient } from '@supabase/supabase-js';
import { PageVerificationReviewQueue } from '@/features/pages/PageVerificationReviewQueue';
import { WithdrawalCenter } from '@/features/finance/WithdrawalCenter';

type WR = { id: string; user_id: string; amount: number; currency: string; bank_name: string; account_last4: string | null; account_name: string; bank_country: string | null; status: string; admin_note: string | null; created_at: string };
type SA = Pick<Tables<'studio_accounts'>, 'id' | 'user_id' | 'tier' | 'status' | 'company_name' | 'cac_number' | 'tax_id' | 'seats' | 'created_at'>;

function isWithdrawalRow(value: unknown): value is WR {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string' && typeof row.user_id === 'string'
    && typeof row.amount === 'number' && typeof row.currency === 'string'
    && typeof row.bank_name === 'string' && (typeof row.account_last4 === 'string' || row.account_last4 === null)
    && typeof row.account_name === 'string' && (typeof row.bank_country === 'string' || row.bank_country === null)
    && typeof row.status === 'string' && (typeof row.admin_note === 'string' || row.admin_note === null)
    && typeof row.created_at === 'string';
}

export default function Payouts() {
  usePageTitle('Admin: Payouts & Studio Tiers');
  const [accts, setAccts] = useState<SA[]>([]);

  const load = async () => {
    const { data, error } = await supabase.from('studio_accounts')
      .select('id,user_id,tier,status,company_name,cac_number,tax_id,seats,created_at')
      .order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    setAccts(data ?? []);
  };
  useEffect(() => { load(); }, []);

  const setA = async (id: string, status: string) => {
    if (!window.confirm(`Confirm ${status} of this Studio application? This changes the application status and must be supported by reviewed verification evidence.`)) return;
    const { error } = await supabase.from('studio_accounts').update({ status }).eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Tier ${status}`);
    await load();
  };

  return (
    <AdminLayout title="Payouts & Studio Tiers" description="Approve withdrawals and Creator/Business verifications">
      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Page seller verification</CardTitle><p className="text-sm text-muted-foreground">Review verified business identity before a Page storefront can publish seller disclosures.</p></CardHeader>
          <CardContent><PageVerificationReviewQueue client={supabase as unknown as SupabaseClient} /></CardContent>
        </Card>
        <Card><CardContent className="p-5"><WithdrawalCenter client={supabase as unknown as SupabaseClient} /></CardContent></Card>

        <Card>
          <CardHeader><CardTitle>Studio tier applications (KYC / KYB)</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Tier</TableHead><TableHead>Company</TableHead><TableHead>CAC / TIN</TableHead><TableHead>Seats</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
              <TableBody>
                {accts.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">No applications</TableCell></TableRow>}
                {accts.map(a => (
                  <TableRow key={a.id}>
                    <TableCell className="capitalize">{a.tier}</TableCell>
                    <TableCell>{a.company_name || '—'}</TableCell>
                    <TableCell className="text-xs">{a.cac_number || '—'} / {a.tax_id || '—'}</TableCell>
                    <TableCell>{a.seats}</TableCell>
                    <TableCell><Badge variant="secondary">{a.status}</Badge></TableCell>
                    <TableCell className="space-x-1 whitespace-nowrap">
                      {a.status !== 'approved' && <Button size="sm" onClick={() => setA(a.id, 'approved')}>Approve</Button>}
                      {a.status !== 'rejected' && <Button size="sm" variant="outline" onClick={() => setA(a.id, 'rejected')}>Reject</Button>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
