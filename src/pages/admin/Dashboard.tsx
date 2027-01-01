import { useCallback, useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { StatCard } from '@/components/admin/StatCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Users, DollarSign, Activity, TrendingUp, Film, Loader2, Ticket, Upload
} from 'lucide-react';
import { Link } from "@/lib/routing/router-compat";
import { usePageTitle } from '@/hooks/usePageTitle';
import { supabase } from '@/integrations/supabase/client';
import { AdminAnalyticsOverviewSchema } from '@/lib/api-schemas/admin-analytics';

type RecentTicket = { id: string; email: string | null; price: number | null; currency: string | null; payment_status: string | null; screening: { title: string | null } | null };
type RecentSubmission = { id: string; project_title: string | null; submitter_name: string | null; status: string; created_at: string };
type DashboardMetrics = { revenueByCurrency: Record<string, number> | null; totalTickets: number | null; totalScreenings: number | null; completedTickets: number | null };
const formatMoney = (amount: number, currency: string) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount); } catch { return currency + ' ' + amount.toLocaleString(); } };

export default function AdminDashboard() {
  usePageTitle('Admin: Dashboard');
  const [metrics, setMetrics] = useState<DashboardMetrics>({ revenueByCurrency: {}, totalTickets: 0, totalScreenings: 0, completedTickets: 0 });
  const [recentTickets, setRecentTickets] = useState<RecentTicket[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<RecentSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true); setLoadErrors([]); setLoadWarning(null);
    try {
      const { data, error } = await supabase.functions.invoke('admin-analytics-overview', { body: { range: '30d' } });
      if (error) throw error;
      const parsed = AdminAnalyticsOverviewSchema.safeParse(data);
      if (!parsed.success) throw new Error('The analytics service returned data outside its published contract.');
      const dashboard = parsed.data.dashboard;
      setMetrics({ revenueByCurrency: dashboard.revenueByCurrency, totalTickets: dashboard.totalTickets, totalScreenings: dashboard.totalScreenings, completedTickets: dashboard.completedTickets });
      setRecentTickets(dashboard.recentTickets as RecentTicket[]);
      setRecentSubmissions(dashboard.recentSubmissions as RecentSubmission[]);
      if (dashboard.truncated || parsed.data.truncated) {
        setLoadWarning('Some analytics data reached the safe query limit. Revenue is withheld when its full source set cannot be confirmed.');
      }
    } catch (err) {
      console.error('admin_dashboard_load_failed', err); setLoadErrors(['Dashboard data']); setLoadWarning(null);
      setMetrics({ revenueByCurrency: null, totalTickets: null, totalScreenings: null, completedTickets: null }); setRecentTickets([]); setRecentSubmissions([]);
    } finally { setLoading(false); }
  }, []);;
  useEffect(() => { void fetchDashboard(); }, [fetchDashboard]);

  const revenueLabel = metrics.revenueByCurrency === null ? 'Unavailable' : Object.entries(metrics.revenueByCurrency).sort(([a], [b]) => a.localeCompare(b)).map(([currency, amount]) => formatMoney(amount, currency)).join(' · ') || '—';
  const retryDashboard = () => void fetchDashboard();

  return (
    <AdminLayout title="Dashboard" description="Platform overview & latest metrics">
      {loadErrors.length > 0 && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"><p className="text-destructive">Some administration data is unavailable ({loadErrors.join(', ')}). Unavailable values are not reported as zero.</p><Button type="button" size="sm" variant="outline" onClick={retryDashboard}>Retry</Button></div>}
      {loadWarning && <div role="status" className="mb-5 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm text-warning-foreground">{loadWarning}</div>}
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Gross ticket sales" value={loading ? '...' : revenueLabel} icon={<DollarSign className="h-5 w-5" />} variant="primary" />
        <StatCard title="Tickets Sold" value={loading ? '...' : metrics.completedTickets === null ? 'Unavailable' : metrics.completedTickets.toString()} icon={<Ticket className="h-5 w-5" />} variant="success" />
        <StatCard title="Total Screenings" value={loading ? '...' : metrics.totalScreenings === null ? 'Unavailable' : metrics.totalScreenings.toString()} icon={<Film className="h-5 w-5" />} />
        <StatCard title="Non-completed tickets" value={loading ? '...' : metrics.totalTickets === null || metrics.completedTickets === null ? 'Unavailable' : (metrics.totalTickets - metrics.completedTickets).toString()} icon={<Activity className="h-5 w-5" />} variant="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Revenue */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Revenue Overview
            </CardTitle>
            <CardDescription>Gross ticket sales grouped by transaction currency</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-60 flex items-center justify-center text-muted-foreground">
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : metrics.revenueByCurrency === null ? (
                <p role="alert" className="text-sm text-destructive">Revenue data is unavailable. Retry to load ticket sales.</p>
              ) : Object.keys(metrics.revenueByCurrency).length === 0 ? (
                <div className="text-center">
                  <Film className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
                  <p className="font-medium">No sales data yet</p>
                  <p className="text-sm">Revenue charts will appear once tickets are sold</p>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-4xl font-bold text-primary">{revenueLabel}</p>
                  <p className="text-sm mt-2">Gross ticket sales grouped by transaction currency</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/admin/screenings"><Film className="h-4 w-4 mr-2" />Manage Screenings</Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/admin/sales"><TrendingUp className="h-4 w-4 mr-2" />Sales Analytics</Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/admin/users"><Users className="h-4 w-4 mr-2" />User Management</Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/admin/filmmaker"><Upload className="h-4 w-4 mr-2" />Filmmaker Submissions</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Recent Tickets</CardTitle>
              <CardDescription>Latest ticket purchases</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/sales">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {loadErrors.includes('Recent tickets') || loadErrors.includes('Dashboard data') ? <p role="alert" className="text-sm text-destructive text-center py-8">Recent ticket records are unavailable.</p> : recentTickets.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No tickets yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Movie</TableHead>
                    <TableHead className="text-xs">Email</TableHead>
                    <TableHead className="text-xs">Amount</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTickets.map(t => (
                    <TableRow key={t.id}>
                      <TableCell className="text-xs font-medium">{t.screening?.title?.substring(0, 20) || '—'}</TableCell>
                      <TableCell className="text-xs">{t.email}</TableCell>
                      <TableCell className="text-xs">{t.currency ? formatMoney(Number(t.price), t.currency) : 'Currency unavailable'}</TableCell>
                      <TableCell>
                        <Badge variant={t.payment_status === 'completed' ? 'default' : 'secondary'} className="text-[10px]">
                          {t.payment_status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Recent Submissions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Recent Submissions</CardTitle>
              <CardDescription>Latest filmmaker submissions</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/filmmaker">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {loadErrors.includes('Recent submissions') || loadErrors.includes('Dashboard data') ? <p role="alert" className="text-sm text-destructive text-center py-8">Recent submissions are unavailable.</p> : recentSubmissions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No submissions yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Project</TableHead>
                    <TableHead className="text-xs">Filmmaker</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentSubmissions.map(s => (
                    <TableRow key={s.id}>
                      <TableCell className="text-xs font-medium">{s.project_title}</TableCell>
                      <TableCell className="text-xs">{s.submitter_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] capitalize">{s.status}</Badge>
                      </TableCell>
                      <TableCell className="text-xs">{new Date(s.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
