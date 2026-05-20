import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { lookupKey, lookupKeys } from '@/lib/formatters';

// Empty PROXY_BASE → relative URLs (dashboard and form-proxy share the domain).
const PROXY_BASE = '';
const APP_ID = '6a0d63246b87a127aed77889';
const SUBMIT_PATH = `/rest/apps/${APP_ID}/records`;
const ALTCHA_SCRIPT_SRC = 'https://cdn.jsdelivr.net/npm/altcha/dist/altcha.min.js';

async function submitPublicForm(fields: Record<string, unknown>, captchaToken: string) {
  const res = await fetch(`${PROXY_BASE}/api${SUBMIT_PATH}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Captcha-Token': captchaToken,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || 'Submission failed');
  }
  return res.json();
}


function cleanFields(fields: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value == null) continue;
    if (typeof value === 'object' && !Array.isArray(value) && 'key' in (value as any)) {
      cleaned[key] = (value as any).key;
    } else if (Array.isArray(value)) {
      cleaned[key] = value.map(item =>
        typeof item === 'object' && item !== null && 'key' in item ? item.key : item
      );
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export default function PublicFormAnmeldungZurFeier() {
  const [fields, setFields] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const captchaRef = useRef<HTMLElement | null>(null);

  // Load the ALTCHA web component script once per page.
  useEffect(() => {
    if (document.querySelector(`script[src="${ALTCHA_SCRIPT_SRC}"]`)) return;
    const s = document.createElement('script');
    s.src = ALTCHA_SCRIPT_SRC;
    s.defer = true;
    document.head.appendChild(s);
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    const qIdx = hash.indexOf('?');
    if (qIdx === -1) return;
    const params = new URLSearchParams(hash.slice(qIdx + 1));
    const prefill: Record<string, any> = {};
    params.forEach((value, key) => { prefill[key] = value; });
    if (Object.keys(prefill).length) setFields(prev => ({ ...prefill, ...prev }));
  }, []);

  function readCaptchaToken(): string | null {
    const el = captchaRef.current as any;
    if (!el) return null;
    return el.value || el.getAttribute('value') || null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = readCaptchaToken();
    if (!token) {
      setError('Bitte warte auf die Spam-Prüfung und versuche es erneut.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitPublicForm(cleanFields(fields), token);
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Etwas ist schiefgelaufen. Bitte versuche es erneut.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-md">
          <div className="h-16 w-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <svg className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold">Vielen Dank!</h2>
          <p className="text-muted-foreground">Deine Eingabe wurde erfolgreich übermittelt.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setSubmitted(false); setFields({}); }}>
            Weitere Eingabe
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-foreground">Anmeldung zur Feier — Formular</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
          <div className="space-y-2">
            <Label htmlFor="vorname">Vorname</Label>
            <Input
              id="vorname"
              placeholder=""
              value={fields.vorname ?? ''}
              onChange={e => setFields(f => ({ ...f, vorname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nachname">Nachname</Label>
            <Input
              id="nachname"
              placeholder=""
              value={fields.nachname ?? ''}
              onChange={e => setFields(f => ({ ...f, nachname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-Mail-Adresse</Label>
            <Input
              id="email"
              type="email"
              placeholder=""
              value={fields.email ?? ''}
              onChange={e => setFields(f => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="telefon">Telefonnummer</Label>
            <Input
              id="telefon"
              value={fields.telefon ?? ''}
              onChange={e => setFields(f => ({ ...f, telefon: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnahme">Teilnahme bestätigen</Label>
            <div role="radiogroup" className="flex flex-wrap gap-1.5">
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.teilnahme) === 'nimmt_teil'}
                onClick={() => setFields(f => ({ ...f, teilnahme: (lookupKey(f.teilnahme) === 'nimmt_teil' ? undefined : 'nimmt_teil') as any }))}
                className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.teilnahme) === 'nimmt_teil'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                Ich nehme teil
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.teilnahme) === 'nimmt_nicht_teil'}
                onClick={() => setFields(f => ({ ...f, teilnahme: (lookupKey(f.teilnahme) === 'nimmt_nicht_teil' ? undefined : 'nimmt_nicht_teil') as any }))}
                className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.teilnahme) === 'nimmt_nicht_teil'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                Ich nehme leider nicht teil
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="anzahl_begleitpersonen">Anzahl der Begleitpersonen</Label>
            <Input
              id="anzahl_begleitpersonen"
              type="number"
              step="any"
              min={0}
              placeholder=""
              value={fields.anzahl_begleitpersonen ?? ''}
              onChange={e => { const n = e.target.value ? Math.max(0, Number(e.target.value)) : undefined; setFields(f => ({ ...f, anzahl_begleitpersonen: n })); }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ernaehrung">Ernährungsweise</Label>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="ernaehrung_vegetarisch"
                  checked={lookupKeys(fields.ernaehrung).includes('vegetarisch')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.ernaehrung);
                      const next = checked ? [...current, 'vegetarisch'] : current.filter(k => k !== 'vegetarisch');
                      return { ...f, ernaehrung: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="ernaehrung_vegetarisch" className="font-normal">Vegetarisch</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="ernaehrung_vegan"
                  checked={lookupKeys(fields.ernaehrung).includes('vegan')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.ernaehrung);
                      const next = checked ? [...current, 'vegan'] : current.filter(k => k !== 'vegan');
                      return { ...f, ernaehrung: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="ernaehrung_vegan" className="font-normal">Vegan</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="ernaehrung_glutenfrei"
                  checked={lookupKeys(fields.ernaehrung).includes('glutenfrei')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.ernaehrung);
                      const next = checked ? [...current, 'glutenfrei'] : current.filter(k => k !== 'glutenfrei');
                      return { ...f, ernaehrung: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="ernaehrung_glutenfrei" className="font-normal">Glutenfrei</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="ernaehrung_laktosefrei"
                  checked={lookupKeys(fields.ernaehrung).includes('laktosefrei')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.ernaehrung);
                      const next = checked ? [...current, 'laktosefrei'] : current.filter(k => k !== 'laktosefrei');
                      return { ...f, ernaehrung: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="ernaehrung_laktosefrei" className="font-normal">Laktosefrei</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="ernaehrung_keine_wuensche"
                  checked={lookupKeys(fields.ernaehrung).includes('keine_wuensche')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.ernaehrung);
                      const next = checked ? [...current, 'keine_wuensche'] : current.filter(k => k !== 'keine_wuensche');
                      return { ...f, ernaehrung: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="ernaehrung_keine_wuensche" className="font-normal">Keine besonderen Wünsche</Label>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="allergien">Allergien oder Unverträglichkeiten</Label>
            <Textarea
              id="allergien"
              placeholder=""
              value={fields.allergien ?? ''}
              onChange={e => setFields(f => ({ ...f, allergien: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hinweise">Sonstige Anmerkungen</Label>
            <Textarea
              id="hinweise"
              placeholder=""
              value={fields.hinweise ?? ''}
              onChange={e => setFields(f => ({ ...f, hinweise: e.target.value }))}
              rows={3}
            />
          </div>

          <altcha-widget
            ref={captchaRef as any}
            challengeurl={`${PROXY_BASE}/api/_challenge?path=${encodeURIComponent(SUBMIT_PATH)}`}
            auto="onsubmit"
            hidefooter
          />

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Wird gesendet...' : 'Absenden'}
          </Button>
        </form>

        <p className="text-xs text-muted-foreground text-center mt-4">
          Powered by Klar
        </p>
      </div>
    </div>
  );
}
