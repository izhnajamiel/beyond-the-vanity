'use client'

import { useState, useTransition } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { deleteRecord, saveRecord } from '@/app/data-management/actions'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ManagedRecord } from '@/lib/data/management-types'
import { OriginBadge, formatCell } from './origin-badge'
import type { SectionDef } from './sections'

const META_KEYS = new Set(['id', 'origin', 'source', 'sourceRecordedAt', 'updatedAt'])

function humanize(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())
}

function ErrorNotice({ message }: { message: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {message}
    </p>
  )
}

export function ViewRecordDialog({
  record,
  section,
  onOpenChange,
}: {
  record: ManagedRecord | null
  section: SectionDef
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={record !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto bg-card sm:max-w-lg">
        {record && (
          <>
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl font-normal capitalize">{section.singular} details</DialogTitle>
              <DialogDescription>
                {record.origin === 'cscp_import'
                  ? 'Imported source record. It is preserved as published and cannot be edited or deleted.'
                  : 'Company-entered record.'}
              </DialogDescription>
            </DialogHeader>
            <dl className="divide-y divide-border text-sm">
              {Object.entries(record)
                .filter(([k]) => !META_KEYS.has(k))
                .map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[9rem_1fr] gap-3 py-2">
                    <dt className="text-muted-foreground">{humanize(k)}</dt>
                    <dd className="break-words">{formatCell(v)}</dd>
                  </div>
                ))}
            </dl>
            <div className="rounded-2xl bg-secondary p-4 text-sm">
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-rose">Origin &amp; timestamps</h3>
              <dl className="mt-3 grid grid-cols-[9rem_1fr] gap-x-3 gap-y-2">
                <dt className="text-muted-foreground">Origin</dt>
                <dd>
                  <OriginBadge origin={record.origin} />
                </dd>
                <dt className="text-muted-foreground">Source</dt>
                <dd>{record.source}</dd>
                <dt className="text-muted-foreground">Source recorded</dt>
                <dd>{formatCell(record.sourceRecordedAt, 'date')}</dd>
                <dt className="text-muted-foreground">Last updated</dt>
                <dd>{formatCell(record.updatedAt, 'date')}</dd>
                <dt className="text-muted-foreground">Record ID</dt>
                <dd className="font-mono text-xs">{record.id}</dd>
              </dl>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function RecordFormDialog({
  open,
  section,
  record,
  onOpenChange,
}: {
  open: boolean
  section: SectionDef
  record: ManagedRecord | null
  onOpenChange: (open: boolean) => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const editing = record !== null

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const payload: Record<string, string> = {}
    for (const f of section.fields) payload[f.key] = String(data.get(f.key) ?? '').trim()
    setError(null)
    startTransition(async () => {
      const result = await saveRecord(section.key, payload, record?.id)
      if (result.ok) onOpenChange(false)
      else setError(result.error)
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setError(null)
        onOpenChange(o)
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-normal capitalize">
            {editing ? 'Edit' : 'Add'} {section.singular}
          </DialogTitle>
          <DialogDescription>
            New and edited entries are stored as company-entered records, kept separate from imported CSCP data.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" key={record?.id ?? 'new'}>
          {section.fields.map((f) => {
            const id = `${section.key}-${f.key}`
            const defaultValue = record?.[f.key] == null ? '' : String(record[f.key])
            return (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={id}>
                  {f.label}
                  {f.required && <span className="text-rose"> *</span>}
                </Label>
                {f.type === 'textarea' ? (
                  <Textarea id={id} name={f.key} defaultValue={defaultValue} maxLength={500} />
                ) : (
                  <Input
                    id={id}
                    name={f.key}
                    type={f.type ?? 'text'}
                    required={f.required}
                    defaultValue={defaultValue}
                    maxLength={500}
                  />
                )}
              </div>
            )
          })}
          {error && <ErrorNotice message={error} />}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending} className="bg-rose text-primary-foreground hover:bg-rose/85">
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {pending ? 'Saving…' : editing ? 'Save changes' : `Add ${section.singular}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteRecordDialog({
  record,
  section,
  onOpenChange,
}: {
  record: ManagedRecord | null
  section: SectionDef
  onOpenChange: (open: boolean) => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function confirm() {
    if (!record) return
    setError(null)
    startTransition(async () => {
      const result = await deleteRecord(section.key, record.id)
      if (result.ok) onOpenChange(false)
      else setError(result.error)
    })
  }

  return (
    <AlertDialog
      open={record !== null}
      onOpenChange={(o) => {
        if (!o) setError(null)
        onOpenChange(o)
      }}
    >
      <AlertDialogContent className="bg-card">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-serif text-xl font-normal">Delete this {section.singular}?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes the company-entered record and adds an entry to the activity log. Imported CSCP
            records are never affected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <ErrorNotice message={error} />}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={confirm} disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {pending ? 'Deleting…' : 'Delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
