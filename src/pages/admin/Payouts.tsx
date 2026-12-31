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

type SA = Pick<Tables<'studio_accounts'>, 'id' | 'user_id' | 'tier' | 'status' | 'company_name' | 'cac_number' | 'seats' | 'created_at'> & { tax_identifier_suffix: string | null };

export default function Payouts() {
  usePageTitle('Admin: Payouts & Studio Tiers');
  const [accts, setAccts] = useState<SA[]>([]);

  const load = async () => {
    const { data, error } = await supabase.functions.invoke('admin-studio-management', {
      body: { action: 'list_studio_applications', limit: 250 },
    });
    if (error) toast.error('Studio applications could not be loaded. Check administrator access and retry.');
    setAccts((data?.applications ?? []) as SA[]);
  };
  useEffect(() => { load(); }, []);

  const setA = async (id: string, status: 'approved' | 'rejected') => {
    const reason = window.prompt(`Enter the evidence-based reason for ${status} (minimum 10 characters).`);
    if (reason === null) return;
    if (reason.trim().length < 10) {
      toast.error('Enter a review reason of at least 10 characters.');
      return;
    }
    const { error } = await supabase.rpc('review_studio_account', {
      p_account_id: id,
      p_decision: status,
      p_reason: reason.trim(),
    });
    if (error) {
      toast.error(error.message.includes('business_evidence_required')
        ? 'Business approval requires reviewed identity, rights declaration and CAC evidence.'
        : 'Studio review was not saved. Check the application status and administrator permissions.');
      return;
    }
    toast.success(`Studio application ${status}.`);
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
                    <TableCell className="text-xs">{a.cac_number || '—'} / {a.tax_identifier_suffix ? `••••${a.tax_identifier_suffix}` : '—'}</TableCell>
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
