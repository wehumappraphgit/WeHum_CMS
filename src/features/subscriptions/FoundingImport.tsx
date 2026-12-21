import { useState } from 'react';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Checkbox } from '../../ui/Checkbox';
import { Dialog } from '../../ui/Dialog';
import { toast } from '../../ui/Toast';
import { subsApi, type FoundingPreview } from './api';

const MAX_BYTES = 500_000;

/** Podia buyers (Name, Email) → the list that unlocks Premium at sign-in. Checked first, saved only on the button. */
export function FoundingImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [prev, setPrev] = useState<FoundingPreview | null>(null);
  const [skip, setSkip] = useState(false);
  const [busy, setBusy] = useState(false);
  const close = () => {
    setCsv('');
    setFileName('');
    setPrev(null);
    setSkip(false);
    onClose();
  };
  const read = async (file: File | undefined) => {
    if (!file) return;
    setPrev(null);
    setSkip(false);
    setFileName(file.name);
    if (file.size > MAX_BYTES) {
      setCsv('');
      setPrev({ fileError: 'This file is too large. Use a .csv with only Name and Email columns.', listed: 0, valid: 0, alreadyListed: 0, duplicates: 0, invalid: 0, rows: [] });
      return;
    }
    const text = await file.text();
    setCsv(text);
    setBusy(true);
    try {
      setPrev(await subsApi.foundingPreview(text));
    } catch (e) {
      toast.apiError(e);
    } finally {
      setBusy(false);
    }
  };
  const go = async () => {
    setBusy(true);
    try {
      const r = await subsApi.foundingImport(csv, skip);
      toast.success(`${r.added} buyers added`, r.alreadyListed ? `${r.alreadyListed} were already on the list` : undefined);
      close();
    } catch (e) {
      toast.apiError(e);
    } finally {
      setBusy(false);
    }
  };
  const canGo = !!prev && !prev.fileError && prev.valid > 0 && (prev.invalid === 0 || skip);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && close()}
      title="Import founding buyers"
      description="The Podia list: one buyer per row, with Name and Email. When a buyer signs in to the app with that email (verified), they get Premium from the release date for 13 months."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button disabled={!canGo} loading={busy} onClick={() => void go()}>
            Import {prev?.valid ?? ''} buyers
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            CSV file
            <input type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={(e) => void read(e.target.files?.[0])} className="text-sm font-normal" />
          </label>
          <Button variant="outline" size="sm" onClick={() => void subsApi.foundingTemplate().catch(toast.apiError)}>
            Download template
          </Button>
        </div>
        <p className="text-sm text-text-muted">
          First row must be the header <span className="font-mono">Name,Email</span>. Emails are matched exactly, ignoring capital letters. Running it again is safe: buyers already on the list are skipped.
        </p>
        {prev?.fileError ? (
          <p role="alert" className="rounded-card border border-border px-3 py-2 text-sm text-danger-text">
            {fileName ? `${fileName}: ` : ''}
            {prev.fileError}
          </p>
        ) : null}
        {prev && !prev.fileError ? (
          <div className="flex flex-col gap-2" data-testid="founding-preview">
            <p className="text-sm">
              <strong>{prev.valid}</strong> new · <strong>{prev.alreadyListed}</strong> already on the list · <strong>{prev.duplicates}</strong> repeated in the file ·{' '}
              <strong>{prev.invalid}</strong> with errors
            </p>
            <ul className="max-h-56 overflow-auto rounded-card border border-border text-sm">
              {prev.rows.map((r) => (
                <li key={r.line} className="flex items-start gap-2 border-b border-border px-3 py-1.5 last:border-0">
                  <span className="w-10 shrink-0 text-text-muted">#{r.line}</span>
                  <span className="min-w-0 flex-1 truncate font-mono">{r.email || '—'}</span>
                  {r.status === 'ok' ? (
                    <Badge tone="teal" size="sm">
                      New
                    </Badge>
                  ) : (
                    <span className={r.status === 'invalid' ? 'text-danger-text' : 'text-text-muted'}>{r.error}</span>
                  )}
                </li>
              ))}
            </ul>
            {prev.invalid > 0 ? (
              <Checkbox label="Import only the valid rows" checked={skip} onChange={(e) => setSkip(e.target.checked)} />
            ) : null}
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
