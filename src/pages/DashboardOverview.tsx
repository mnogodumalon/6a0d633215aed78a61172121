import { useDashboardData } from '@/hooks/useDashboardData';
import type { AnmeldungZurFeier } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { displayMultiLookup, lookupKey } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AnmeldungZurFeierDialog } from '@/components/dialogs/AnmeldungZurFeierDialog';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconSearch, IconUsers, IconUserCheck, IconUserOff,
  IconPencil, IconTrash, IconMail, IconPhone, IconLeaf,
} from '@tabler/icons-react';

const APPGROUP_ID = '6a0d633215aed78a61172121';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const { anmeldungZurFeier, loading, error, fetchAll } = useDashboardData();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'alle' | 'teilnehmer' | 'absagen'>('alle');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<AnmeldungZurFeier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AnmeldungZurFeier | null>(null);

  const stats = useMemo(() => {
    const total = anmeldungZurFeier.length;
    const teilnehmer = anmeldungZurFeier.filter(r => lookupKey(r.fields.teilnahme) === 'nimmt_teil');
    const absagen = anmeldungZurFeier.filter(r => lookupKey(r.fields.teilnahme) === 'nimmt_nicht_teil');
    const begleitpersonen = teilnehmer.reduce((sum, r) => sum + (r.fields.anzahl_begleitpersonen ?? 0), 0);
    const gesamtPersonen = teilnehmer.length + begleitpersonen;
    return { total, teilnehmer: teilnehmer.length, absagen: absagen.length, gesamtPersonen };
  }, [anmeldungZurFeier]);

  const filtered = useMemo(() => {
    let list = anmeldungZurFeier;
    if (filter === 'teilnehmer') list = list.filter(r => lookupKey(r.fields.teilnahme) === 'nimmt_teil');
    else if (filter === 'absagen') list = list.filter(r => lookupKey(r.fields.teilnahme) === 'nimmt_nicht_teil');
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(r =>
        `${r.fields.vorname ?? ''} ${r.fields.nachname ?? ''} ${r.fields.email ?? ''}`.toLowerCase().includes(q)
      );
    }
    return list;
  }, [anmeldungZurFeier, filter, search]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteAnmeldungZurFeierEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Gästeliste</h1>
          <p className="text-sm text-muted-foreground">Anmeldungen zur Feier am 20. Mai</p>
        </div>
        <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }} size="sm">
          <IconPlus size={16} className="mr-1.5 shrink-0" />
          Anmeldung erfassen
        </Button>
      </div>

      {/* KPI-Karten */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Anmeldungen gesamt"
          value={String(stats.total)}
          description="Einträge"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Zusagen"
          value={String(stats.teilnehmer)}
          description="nehmen teil"
          icon={<IconUserCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Absagen"
          value={String(stats.absagen)}
          description="nehmen nicht teil"
          icon={<IconUserOff size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Personen gesamt"
          value={String(stats.gesamtPersonen)}
          description="inkl. Begleitpersonen"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Filter + Suche */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-48">
          <IconSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
          <Input
            placeholder="Name oder E-Mail suchen…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5">
          {(['alle', 'teilnehmer', 'absagen'] as const).map(f => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
            >
              {f === 'alle' ? 'Alle' : f === 'teilnehmer' ? 'Zusagen' : 'Absagen'}
            </Button>
          ))}
        </div>
      </div>

      {/* Gästeliste */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <IconUsers size={48} stroke={1.5} />
          <p className="text-sm">
            {search || filter !== 'alle' ? 'Keine Einträge gefunden.' : 'Noch keine Anmeldungen vorhanden.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(record => (
            <GuestCard
              key={record.record_id}
              record={record}
              onEdit={() => { setEditRecord(record); setDialogOpen(true); }}
              onDelete={() => setDeleteTarget(record)}
            />
          ))}
        </div>
      )}

      {/* Dialoge */}
      <AnmeldungZurFeierDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateAnmeldungZurFeierEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createAnmeldungZurFeierEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['AnmeldungZurFeier']}
        enablePhotoLocation={AI_PHOTO_LOCATION['AnmeldungZurFeier']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Anmeldung löschen"
        description={`Soll die Anmeldung von ${deleteTarget?.fields.vorname ?? ''} ${deleteTarget?.fields.nachname ?? ''} wirklich gelöscht werden?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function GuestCard({
  record,
  onEdit,
  onDelete,
}: {
  record: AnmeldungZurFeier;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const status = lookupKey(record.fields.teilnahme);
  const name = [record.fields.vorname, record.fields.nachname].filter(Boolean).join(' ') || '(Kein Name)';
  const ernaehrung = displayMultiLookup(record.fields.ernaehrung);
  const hatErnaehrung = ernaehrung !== '—' && ernaehrung !== '';

  return (
    <div className="bg-card border border-border rounded-2xl p-4 space-y-3 overflow-hidden">
      {/* Name + Status */}
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <p className="font-medium text-foreground truncate">{name}</p>
          {record.fields.anzahl_begleitpersonen != null && record.fields.anzahl_begleitpersonen > 0 && (
            <p className="text-xs text-muted-foreground">
              +{record.fields.anzahl_begleitpersonen} Begleitperson{record.fields.anzahl_begleitpersonen > 1 ? 'en' : ''}
            </p>
          )}
        </div>
        <TeilnahmeStatus status={status} />
      </div>

      {/* Kontakt */}
      <div className="space-y-1">
        {record.fields.email && (
          <div className="flex items-center gap-2 min-w-0">
            <IconMail size={13} className="shrink-0 text-muted-foreground" />
            <span className="text-xs text-muted-foreground truncate">{record.fields.email}</span>
          </div>
        )}
        {record.fields.telefon && (
          <div className="flex items-center gap-2 min-w-0">
            <IconPhone size={13} className="shrink-0 text-muted-foreground" />
            <span className="text-xs text-muted-foreground truncate">{record.fields.telefon}</span>
          </div>
        )}
      </div>

      {/* Ernährung */}
      {hatErnaehrung && (
        <div className="flex items-start gap-1.5 flex-wrap">
          <IconLeaf size={13} className="shrink-0 text-muted-foreground mt-0.5" />
          <span className="text-xs text-muted-foreground line-clamp-2">{ernaehrung}</span>
        </div>
      )}

      {/* Hinweise/Allergien */}
      {(record.fields.allergien || record.fields.hinweise) && (
        <p className="text-xs text-muted-foreground line-clamp-2 border-t border-border pt-2">
          {record.fields.allergien || record.fields.hinweise}
        </p>
      )}

      {/* Aktionen */}
      <div className="flex gap-2 pt-1 border-t border-border">
        <Button variant="outline" size="sm" className="flex-1" onClick={onEdit}>
          <IconPencil size={14} className="mr-1.5 shrink-0" />
          Bearbeiten
        </Button>
        <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={onDelete}>
          <IconTrash size={14} className="shrink-0" />
        </Button>
      </div>
    </div>
  );
}

function TeilnahmeStatus({ status }: { status: string | undefined }) {
  if (status === 'nimmt_teil') {
    return <Badge className="bg-green-100 text-green-700 border-green-200 shrink-0 text-xs">Zusage</Badge>;
  }
  if (status === 'nimmt_nicht_teil') {
    return <Badge className="bg-red-100 text-red-700 border-red-200 shrink-0 text-xs">Absage</Badge>;
  }
  return <Badge variant="outline" className="shrink-0 text-xs text-muted-foreground">Ausstehend</Badge>;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          if (content.startsWith('[DONE]')) { setRepairDone(true); setRepairing(false); }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) setRepairFailed(true);
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
