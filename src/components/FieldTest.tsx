import { Bot, ClipboardCopy, CloudOff, Download, ExternalLink, FlaskConical, Loader2, LogOut, MessageSquare, RefreshCw, Send } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { answersForCrop, comparisonPrompt, type Answer } from '../lib/fieldPrompt'
import {
  FieldApiError, OPINION_SOURCES, askClaude, appAnswer, fetchSamples, pendingSamples, saveFieldSettings, saveSample,
  serverStatus, summarise, toCsv, uploadPending,
  type FieldSample, type FieldSettings, type OpinionSource, type Opinions, type OutboxItem, type SourceScore,
} from '../lib/fieldTest'
import { useLocale, type UiKey } from '../locales'
import { fieldInput } from './FieldSaveCard'
import { Button, Card, Pill } from './ui'

type T = ReturnType<typeof useLocale>['t']
type L = ReturnType<typeof useLocale>['locale']

const SOURCE_LABEL: Record<SourceScore['source'], UiKey> = {
  app: 'srcApp', farmer: 'srcFarmer', expert: 'srcExpert', chatgpt: 'srcChatgpt', astra: 'srcAstra', claude: 'srcClaude', claude_auto: 'srcClaudeAuto',
}

const message = (err: unknown) => (err instanceof Error ? err.message : String(err))

function answerLabel(a: Answer | '' | null | undefined, locale: L, t: T): string {
  if (!a) return t('fieldAnswerNone')
  if (a === 'other') return t('answerOther')
  if (a === 'not_sure') return t('answerNotSure')
  return locale.diseases[a].name
}

function appSaid(s: FieldSample, locale: L, t: T): string {
  if (s.app_status === 'not_detected' && s.app_class) return t('notDetectedTitle', { disease: locale.diseases[s.app_class].name })
  if (s.app_status === 'not_a_crop') return t('notCropTitle')
  const a = appAnswer(s)
  if (!a) return t('unsureTitle')
  const pct = s.app_confidence != null ? ` · ${Math.round(s.app_confidence * 100)}%` : ''
  return answerLabel(a, locale, t) + pct
}

/** Field test mode: set up, list samples, compare answers, add opinions. */
export function FieldTest({ settings, onSettings, openId }: {
  settings: FieldSettings | null
  onSettings: (s: FieldSettings | null) => void
  openId?: string
}) {
  if (!settings) return <FieldSetup onDone={onSettings} />
  return <FieldDashboard settings={settings} onLeave={() => onSettings(null)} openId={openId} />
}

function FieldSetup({ onDone }: { onDone: (s: FieldSettings) => void }) {
  const { t } = useLocale()
  const [code, setCode] = useState('')
  const [tester, setTester] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const start = async () => {
    const s = { code: code.trim(), tester: tester.trim() }
    setBusy(true)
    setError('')
    try {
      await serverStatus(s.code)
    } catch (err) {
      setBusy(false)
      if (err instanceof FieldApiError) return setError(err.status === 401 ? t('fieldWrongCode') : err.message)
      // Offline: keep the code anyway; samples wait on the phone and the list shows the error.
    }
    saveFieldSettings(s)
    onDone(s)
  }

  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 text-2xl font-bold text-leaf-900"><FlaskConical aria-hidden /> {t('fieldSetupTitle')}</h2>
      <p className="text-stone-700">{t('fieldSetupBody')}</p>
      <label className="block space-y-1">
        <span className="font-semibold">{t('fieldCode')}</span>
        <input className={fieldInput} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">{t('fieldName')}</span>
        <input className={fieldInput} value={tester} maxLength={80} onChange={(e) => setTester(e.target.value)} />
      </label>
      {error && <p className="text-red-700" role="alert">{error}</p>}
      <Button onClick={start} disabled={busy || !code.trim() || !tester.trim()}>
        {busy && <Loader2 className="animate-spin" aria-hidden />} {busy ? t('fieldChecking') : t('fieldStart')}
      </Button>
    </Card>
  )
}

function FieldDashboard({ settings, onLeave, openId }: { settings: FieldSettings; onLeave: () => void; openId?: string }) {
  const { locale, t } = useLocale()
  const [samples, setSamples] = useState<FieldSample[] | null>(null)
  const [pending, setPending] = useState<OutboxItem[]>([])
  const [claudeReady, setClaudeReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<string | undefined>(openId)

  const load = useCallback(async () => {
    setBusy(true)
    setError('')
    try {
      const up = await uploadPending(settings.code)
      if (up.error) setError(up.error)
      setPending(await pendingSamples())
      setSamples(await fetchSamples(settings.code))
      setClaudeReady((await serverStatus(settings.code)).claude)
    } catch (err) {
      setError(err instanceof FieldApiError ? err.message : t('fieldNoServer'))
      setPending(await pendingSamples().catch(() => []))
    } finally {
      setBusy(false)
    }
  }, [settings.code, t])

  useEffect(() => {
    void load()
  }, [load])

  const download = () => {
    const blob = new Blob(['﻿', toCsv(samples ?? [])], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `fasal-saathi-field-samples-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const current = samples?.find((s) => s.id === selected)
  if (current) {
    return (
      <SampleEditor
        key={current.id}
        sample={current}
        code={settings.code}
        claudeReady={claudeReady}
        onSaved={(s) => setSamples((list) => list?.map((x) => (x.id === s.id ? { ...s, photo_url: x.photo_url } : x)) ?? null)}
        onClose={() => setSelected(undefined)}
      />
    )
  }

  const summary = summarise(samples ?? [])
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-leaf-900"><FlaskConical aria-hidden /> {t('fieldTest')}</h2>
        <span className="text-sm text-stone-600">{t('fieldTester', { name: settings.tester })}</span>
      </div>

      {pending.length > 0 && (
        <Card className="flex items-center justify-between gap-3 bg-amber-50 ring-amber-200">
          <span className="flex items-center gap-2 font-semibold"><CloudOff size={18} aria-hidden /> {t('fieldWaiting', { count: pending.length })}</span>
          <button type="button" onClick={load} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 font-semibold ring-1 ring-amber-300">
            <Send size={16} aria-hidden /> {t('fieldSendNow')}
          </button>
        </Card>
      )}
      {error && <p className="rounded-xl bg-red-50 p-3 text-red-800 ring-1 ring-red-200" role="alert">{t('fieldError', { error })}</p>}

      {summary.confirmed > 0 && (
        <Card className="space-y-2">
          <h3 className="font-bold text-leaf-900">{t('fieldSummaryTitle')}</h3>
          <p className="text-sm text-stone-600">{t('fieldSummaryNote', { confirmed: summary.confirmed, total: summary.total })}</p>
          <table className="w-full text-left text-sm">
            <tbody>
              {summary.scores.filter((s) => s.answered > 0).map((s) => (
                <tr key={s.source} className="border-t border-stone-100">
                  <th className="py-1.5 pr-2 font-semibold">{t(SOURCE_LABEL[s.source])}</th>
                  <td className="py-1.5 pr-2">{t('fieldScore', { agreed: s.agreed, answered: s.answered })}</td>
                  <td className="py-1.5 text-right font-bold">{Math.round((100 * s.agreed) / s.answered)}%</td>
                  <td className="py-1.5 pl-2 text-right text-stone-500">{s.noAnswer > 0 ? t('fieldNoAnswer', { count: s.noAnswer }) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button tone="secondary" onClick={load} disabled={busy} className="text-base">
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />} {t('fieldRefresh')}
        </Button>
        <Button tone="secondary" onClick={download} disabled={!samples?.length} className="text-base">
          <Download aria-hidden /> CSV
        </Button>
      </div>

      <h3 className="text-lg font-bold text-leaf-900">{t('fieldSamplesTitle')} ({(samples?.length ?? 0) + pending.length})</h3>
      {samples === null && busy && <Loader2 className="mx-auto animate-spin" aria-hidden />}
      {samples?.length === 0 && pending.length === 0 && <p className="text-stone-600">{t('fieldNoSamples')}</p>}
      <ul className="space-y-2">
        {pending.map((p) => (
          <li key={p.sample.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 opacity-80 shadow-sm ring-1 ring-black/5">
            <span className="text-2xl" aria-hidden>⏳</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{locale.crops[p.sample.crop]} · {appSaid(p.sample, locale, t)}</p>
              <p className="text-sm text-stone-500">{p.sample.place}</p>
            </div>
            <Pill className="bg-amber-100 text-amber-900">{t('fieldNotSent')}</Pill>
          </li>
        ))}
        {samples?.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => setSelected(s.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm ring-1 ring-black/5 active:bg-leaf-50">
              {s.photo_url ? <img src={s.photo_url} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" /> : <span className="h-14 w-14 shrink-0 rounded-xl bg-stone-100" />}
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-tight">{locale.crops[s.crop]} · {appSaid(s, locale, t)}</p>
                <p className="truncate text-sm text-stone-500">{[s.place, new Date(s.checked_at).toLocaleDateString(locale.code === 'hi' ? 'hi-IN' : 'en-IN')].filter(Boolean).join(' · ')}</p>
                {s.confirmed_class && <p className="text-sm font-semibold text-leaf-800">✓ {answerLabel(s.confirmed_class, locale, t)}</p>}
              </div>
              <span className="flex items-center gap-1 text-sm text-stone-500" title={t('fieldOpinionsTitle')}>
                <MessageSquare size={14} aria-label={t('fieldOpinionsTitle')} /> {Object.keys(s.opinions ?? {}).length}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Button tone="quiet" onClick={onLeave}><LogOut aria-hidden /> {t('fieldLeave')}</Button>
    </div>
  )
}

function SampleEditor({ sample, code, claudeReady, onSaved, onClose }: {
  sample: FieldSample
  code: string
  claudeReady: boolean
  onSaved: (s: FieldSample) => void
  onClose: () => void
}) {
  const { locale, t } = useLocale()
  const answers = answersForCrop(sample.crop)
  const [opinions, setOpinions] = useState<Opinions>(sample.opinions ?? {})
  const [confirmed, setConfirmed] = useState<Answer | ''>(sample.confirmed_class ?? '')
  const [confirmedBy, setConfirmedBy] = useState(sample.confirmed_by)
  const [notes, setNotes] = useState(sample.notes)
  const [status, setStatus] = useState<{ kind: 'idle' | 'saving' | 'saved' | 'asking' | 'copied' } | { kind: 'error'; text: string }>({ kind: 'idle' })

  const setOpinion = (source: OpinionSource, change: Partial<{ class: Answer | ''; text: string }>) =>
    setOpinions((o) => ({ ...o, [source]: { class: '', text: '', ...o[source], ...change } }))

  const save = async () => {
    setStatus({ kind: 'saving' })
    try {
      const manual: Opinions = {}
      for (const source of OPINION_SOURCES) {
        const o = opinions[source]
        if (o && (o.class || o.text.trim())) manual[source] = { class: o.class, text: o.text.trim() }
      }
      const saved = await saveSample(code, sample.id, { opinions: manual, confirmed_class: confirmed || null, confirmed_by: confirmedBy, notes })
      onSaved(saved)
      setStatus({ kind: 'saved' })
    } catch (err) {
      setStatus({ kind: 'error', text: message(err) })
    }
  }

  const ask = async () => {
    setStatus({ kind: 'asking' })
    try {
      const opinion = await askClaude(code, sample.id)
      setOpinions((o) => ({ ...o, claude_auto: opinion }))
      onSaved({ ...sample, opinions: { ...sample.opinions, claude_auto: opinion } })
      setStatus({ kind: 'idle' })
    } catch (err) {
      setStatus({ kind: 'error', text: message(err) })
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(comparisonPrompt(sample.crop))
      setStatus({ kind: 'copied' })
    } catch (err) {
      setStatus({ kind: 'error', text: message(err) })
    }
  }

  const select = (value: Answer | '', onChange: (v: Answer | '') => void, label: string) => (
    <select className={fieldInput} value={value} aria-label={label} onChange={(e) => onChange(e.target.value as Answer | '')}>
      <option value="">{t('fieldAnswerNone')}</option>
      {answers.map((a) => <option key={a} value={a}>{answerLabel(a, locale, t)}</option>)}
    </select>
  )

  const auto = opinions.claude_auto
  return (
    <div className="space-y-4">
      <Card className="flex gap-3">
        {sample.photo_url && <img src={sample.photo_url} alt="" className="h-28 w-28 shrink-0 rounded-xl object-cover" />}
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-stone-500">{locale.crops[sample.crop]} · {sample.place}</p>
          <p><span className="text-sm text-stone-500">{t('fieldAppSaid')}: </span><span className="font-bold">{appSaid(sample, locale, t)}</span></p>
          {sample.photo_url && (
            <a href={sample.photo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-leaf-800 underline">
              <ExternalLink size={14} aria-hidden /> {t('fieldOpenPhoto')}
            </a>
          )}
        </div>
      </Card>

      <Button tone="secondary" onClick={copy}><ClipboardCopy aria-hidden /> {t('fieldCopyQuestion')}</Button>
      {status.kind === 'copied' && <p className="text-sm text-leaf-800" role="status">{t('fieldCopied')}</p>}

      <Card className="space-y-4">
        <h3 className="font-bold text-leaf-900">{t('fieldOpinionsTitle')}</h3>
        {OPINION_SOURCES.map((source) => (
          <fieldset key={source} className="space-y-1.5">
            <legend className="text-sm font-semibold">{t(SOURCE_LABEL[source])}</legend>
            {select(opinions[source]?.class ?? '', (v) => setOpinion(source, { class: v }), t(SOURCE_LABEL[source]))}
            <input
              className={fieldInput}
              placeholder={t('fieldWhy')}
              aria-label={`${t(SOURCE_LABEL[source])}: ${t('fieldWhy')}`}
              maxLength={2000}
              value={opinions[source]?.text ?? ''}
              onChange={(e) => setOpinion(source, { text: e.target.value })}
            />
          </fieldset>
        ))}
        <div className="space-y-1.5 rounded-xl bg-stone-50 p-3">
          <p className="flex items-center gap-2 text-sm font-semibold"><Bot size={16} aria-hidden /> {t('srcClaudeAuto')}</p>
          {auto && (
            <p className="text-sm">
              <span className="font-bold">{answerLabel(auto.class, locale, t)}</span>
              {auto.confidence ? ` (${auto.confidence})` : ''} — {auto.text}
            </p>
          )}
          {claudeReady && (
            <Button tone="secondary" onClick={ask} disabled={status.kind === 'asking'} className="text-base">
              {status.kind === 'asking' ? <Loader2 className="animate-spin" aria-hidden /> : <Bot aria-hidden />} {status.kind === 'asking' ? t('fieldAsking') : t('fieldAskClaude')}
            </Button>
          )}
        </div>
      </Card>

      <Card className="space-y-2">
        <h3 className="font-bold text-leaf-900">{t('fieldConfirmedTitle')}</h3>
        <p className="text-sm text-stone-600">{t('fieldConfirmedHelp')}</p>
        {select(confirmed, setConfirmed, t('fieldConfirmedTitle'))}
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t('fieldConfirmedBy')}</span>
          <input className={fieldInput} maxLength={200} value={confirmedBy} onChange={(e) => setConfirmedBy(e.target.value)} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t('fieldNotes')}</span>
          <textarea className={fieldInput} rows={3} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </Card>

      {status.kind === 'error' && <p className="rounded-xl bg-red-50 p-3 text-red-800 ring-1 ring-red-200" role="alert">{t('fieldError', { error: status.text })}</p>}
      {status.kind === 'saved' && <p className="font-semibold text-leaf-800" role="status">{t('fieldChangesSaved')}</p>}
      <Button onClick={save} disabled={status.kind === 'saving'}>
        {status.kind === 'saving' && <Loader2 className="animate-spin" aria-hidden />} {t('fieldSaveChanges')}
      </Button>
      <Button tone="secondary" onClick={onClose}>{t('back')}</Button>
    </div>
  )
}
