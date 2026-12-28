import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { colors } from '../src/theme';
import { supabase } from '../src/services/supabase';

type AdminState = 'loading' | 'unconfigured' | 'signed-out' | 'denied' | 'ready' | 'error';
type ReportRow = { id: string; station_uuid: string; category: string; details: string | null; created_at: string };

export default function AdminPage() {
  const [state, setState] = useState<AdminState>('loading');
  const [counts, setCounts] = useState({ users: 0, openReports: 0, submissions: 0 });
  const [reportsList, setReportsList] = useState<ReportRow[]>([]);

  const load = async () => {
    if (!supabase) { setState('unconfigured'); return; }
    setState('loading');
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) { setState('error'); return; }
    if (!userData.user) { setState('signed-out'); return; }
    const { data: roles, error: roleError } = await supabase.from('admin_roles').select('role').eq('user_id', userData.user.id).maybeSingle();
    if (roleError) { setState('error'); return; }
    if (!roles || !['admin', 'moderator'].includes(roles.role)) { setState('denied'); return; }
    const [users, reports, submissions, recentReports] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('station_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      supabase.from('station_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('station_reports').select('id,station_uuid,category,details,created_at').eq('status', 'open').order('created_at', { ascending: false }).limit(8),
    ]);
    if (users.error || reports.error || submissions.error || recentReports.error) { setState('error'); return; }
    setCounts({ users: users.count ?? 0, openReports: reports.count ?? 0, submissions: submissions.count ?? 0 });
    setReportsList((recentReports.data ?? []) as ReportRow[]);
    setState('ready');
  };

  useEffect(() => { load(); }, []);
  const closeReport = async (id: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('station_reports').update({ status: 'reviewed', reviewed_at: new Date().toISOString() }).eq('id', id);
    if (error) { setState('error'); return; }
    await load();
  };

  return <AppShell>
    <PageHeader eyebrow="Restricted" title="Admin control center" description="User statistics and content moderation are available only to FreeView administrators." />
    {state === 'loading' ? <ActivityIndicator color={colors.blue} style={{ padding: 24 }} /> : null}
    {state === 'unconfigured' ? <Text style={{ color: colors.muted }}>The dedicated FreeView backend is not configured.</Text> : null}
    {state === 'signed-out' ? <Text style={{ color: colors.muted }}>Sign in with an authorized administrator account to continue.</Text> : null}
    {state === 'denied' ? <Text style={{ color: colors.muted }}>This account does not have the FreeView admin role.</Text> : null}
    {state === 'error' ? <Text style={{ color: colors.coral }}>Admin data could not be loaded. Check database configuration and access policies.</Text> : null}
    {state === 'ready' ? <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 11, marginBottom: 25 }}>{[{ label: 'Registered accounts', value: counts.users }, { label: 'Open stream reports', value: counts.openReports }, { label: 'Pending submissions', value: counts.submissions }].map((metric) => <View key={metric.label} style={{ minWidth: 180, padding: 17, borderRadius: 17, backgroundColor: '#182638', borderWidth: 1, borderColor: '#2B3E53' }}><Text style={{ color: colors.muted, fontSize: 12, fontWeight: '800' }}>{metric.label}</Text><Text style={{ color: colors.white, fontSize: 28, fontWeight: '900', marginTop: 5 }}>{metric.value}</Text></View>)}</View>
      <Text style={{ color: colors.white, fontSize: 19, fontWeight: '900', marginBottom: 10 }}>Recent stream reports</Text>
      {reportsList.map((report) => <View key={report.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 14, marginBottom: 8, borderRadius: 14, backgroundColor: '#182638', borderWidth: 1, borderColor: '#2B3E53' }}><View style={{ flex: 1 }}><Text style={{ color: colors.white, fontSize: 13, fontWeight: '900' }}>{report.category.replace('_', ' ')} · {report.station_uuid.slice(0, 8)}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{report.details || 'No extra details'}</Text></View><Pressable onPress={() => closeReport(report.id)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#27394D' }}><Text style={{ color: colors.white, fontWeight: '800', fontSize: 12 }}>Mark reviewed</Text></Pressable></View>)}
      <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 10 }}>Playback totals, retention charts, and provider uptime are not collected in this first release. Avoid adding tracking until its purpose and retention period are documented.</Text>
    </> : null}
  </AppShell>;
}
