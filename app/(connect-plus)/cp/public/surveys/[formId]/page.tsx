'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  XCircle,
} from 'lucide-react'
import { URLS } from '@/lib/const'
import { getCsrfToken } from '@/lib/csrf-client'
import type {
  CpSurveyFieldDef,
  CpSurveyLogicEvaluation,
  CpSurveyPageDef,
  CpSurveySubmitResponse,
} from '@/lib/types/cp'

interface PublicSurveyPayload {
  id: string
  workspaceId: string
  title: string
  description?: string | null
  formType?: string | null
  isMultiStep: boolean
  fields?: CpSurveyFieldDef[] | null
  pages?: CpSurveyPageDef[] | null
}

function buildPublicHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  const csrf = getCsrfToken()
  if (csrf) headers['X-CSRF-Token'] = csrf
  return headers
}

export default function PublicSurveyRunnerPage() {
  const params = useParams()
  const formId = (params?.formId || '') as string

  const [loading, setLoading] = useState(true)
  const [survey, setSurvey] = useState<PublicSurveyPayload | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [history, setHistory] = useState<string[]>([])
  const [currentPageId, setCurrentPageId] = useState<string | null>(null)
  const [showContactStep, setShowContactStep] = useState(false)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [stepError, setStepError] = useState<string | null>(null)
  const [result, setResult] = useState<CpSurveySubmitResponse | null>(null)

  useEffect(() => {
    if (!formId) {
      setLoadError('Invalid survey link.')
      setLoading(false)
      return
    }

    const endpoint = URLS.surveys.public_one.replace(
      '{formId}',
      encodeURIComponent(formId),
    )

    fetch(endpoint, { method: 'GET', cache: 'no-store' })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as PublicSurveyPayload & {
          message?: string
        }
        if (!res.ok) {
          throw new Error(data.message || 'Survey not found or inactive.')
        }
        setSurvey(data)
        const pages = Array.isArray(data.pages) ? data.pages : []
        if (pages.length > 0) {
          setCurrentPageId(pages[0].id)
          setHistory([pages[0].id])
        }
      })
      .catch((err: unknown) => {
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load survey.',
        )
      })
      .finally(() => setLoading(false))
  }, [formId])

  const pages = Array.isArray(survey?.pages) ? survey!.pages! : []
  const currentPage =
    pages.find((p) => p.id === currentPageId) ?? pages[0] ?? null
  const activeFields: CpSurveyFieldDef[] = currentPage?.fields?.length
    ? currentPage.fields
    : Array.isArray(survey?.fields)
      ? survey!.fields!
      : []

  function setAnswer(key: string, val: unknown) {
    setAnswers((prev) => ({ ...prev, [key]: val }))
    setStepError(null)
  }

  function validateCurrentFields(): boolean {
    for (const f of activeFields) {
      if (!f.required) continue
      const val = answers[f.key]
      const empty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && !val.trim()) ||
        (Array.isArray(val) && val.length === 0)
      if (empty) {
        setStepError(`Please answer "${f.label}".`)
        return false
      }
    }
    return true
  }

  async function finalizeSubmission(pageIdForEval?: string | null) {
    if (!survey) return
    setSubmitting(true)
    setStepError(null)
    try {
      const submitUrl = URLS.surveys.public_submit.replace(
        '{formId}',
        encodeURIComponent(survey.id),
      )
      const res = await fetch(submitUrl, {
        method: 'POST',
        credentials: 'same-origin',
        headers: buildPublicHeaders(),
        body: JSON.stringify({
          answers,
          currentPageId: pageIdForEval || undefined,
          contact:
            contactName.trim() || contactEmail.trim() || contactPhone.trim()
              ? {
                  name: contactName.trim() || undefined,
                  email: contactEmail.trim() || undefined,
                  phone: contactPhone.trim() || undefined,
                }
              : undefined,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as
        | CpSurveySubmitResponse
        | { message?: string }
      if (!res.ok) {
        throw new Error(
          (data as { message?: string }).message || 'Failed to submit survey.',
        )
      }
      setResult(data as CpSurveySubmitResponse)
    } catch (err: unknown) {
      setStepError(
        err instanceof Error ? err.message : 'Unable to submit survey.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleNextStep(e: React.FormEvent) {
    e.preventDefault()
    if (!survey || !validateCurrentFields()) return

    if (pages.length === 0 || !survey.isMultiStep) {
      setShowContactStep(true)
      return
    }

    setSubmitting(true)
    setStepError(null)
    try {
      const evalUrl = URLS.surveys.public_evaluate.replace(
        '{formId}',
        encodeURIComponent(survey.id),
      )
      const res = await fetch(evalUrl, {
        method: 'POST',
        credentials: 'same-origin',
        headers: buildPublicHeaders(),
        body: JSON.stringify({
          currentPageId: currentPage?.id,
          answers,
        }),
      })
      const evalData = (await res
        .json()
        .catch(() => ({}))) as CpSurveyLogicEvaluation & { message?: string }
      if (!res.ok) {
        throw new Error(evalData.message || 'Failed evaluating step logic.')
      }

      if (evalData.disqualified) {
        await finalizeSubmission(currentPage?.id)
        return
      }

      if (evalData.ended || !evalData.nextPageId) {
        setShowContactStep(true)
        return
      }

      setHistory((prev) => [...prev, evalData.nextPageId!])
      setCurrentPageId(evalData.nextPageId)
    } catch (err: unknown) {
      setStepError(
        err instanceof Error ? err.message : 'Unable to proceed to next step.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleBack() {
    if (showContactStep) {
      setShowContactStep(false)
      return
    }
    if (history.length <= 1) return
    const nextHist = history.slice(0, -1)
    setHistory(nextHist)
    setCurrentPageId(nextHist[nextHist.length - 1])
  }

  function renderFieldInput(field: CpSurveyFieldDef) {
    const val = answers[field.key]
    const commonCls =
      'w-full px-3 py-2.5 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] text-sm text-white focus:outline-none focus:border-cp-primary'

    switch (field.type) {
      case 'textarea':
        return (
          <textarea
            rows={3}
            value={String(val ?? '')}
            onChange={(e) => setAnswer(field.key, e.target.value)}
            placeholder={field.placeholder || 'Your answer...'}
            className={commonCls}
          />
        )
      case 'number':
        return (
          <input
            type="number"
            value={val === undefined ? '' : String(val)}
            onChange={(e) =>
              setAnswer(
                field.key,
                e.target.value === '' ? '' : Number(e.target.value),
              )
            }
            placeholder={field.placeholder}
            className={commonCls}
          />
        )
      case 'select':
        return (
          <select
            value={String(val ?? '')}
            onChange={(e) => setAnswer(field.key, e.target.value)}
            className={commonCls}
          >
            <option value="">-- Choose an option --</option>
            {(field.options ?? []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )
      case 'radio':
        return (
          <div className="space-y-2">
            {(field.options ?? []).map((opt) => {
              const checked = val === opt
              return (
                <label
                  key={opt}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-xs transition-colors ${
                    checked
                      ? 'bg-cp-primary/15 border-cp-primary text-white'
                      : 'bg-[#1A1A1A] border-[#2A2A2A] text-neutral-300 hover:border-neutral-600'
                  }`}
                >
                  <input
                    type="radio"
                    name={field.key}
                    checked={checked}
                    onChange={() => setAnswer(field.key, opt)}
                    className="accent-cp-primary"
                  />
                  <span>{opt}</span>
                </label>
              )
            })}
          </div>
        )
      case 'checkbox': {
        const selectedList = Array.isArray(val) ? (val as string[]) : []
        return (
          <div className="space-y-2">
            {(field.options ?? []).map((opt) => {
              const checked = selectedList.includes(opt)
              return (
                <label
                  key={opt}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-xs transition-colors ${
                    checked
                      ? 'bg-cp-primary/15 border-cp-primary text-white'
                      : 'bg-[#1A1A1A] border-[#2A2A2A] text-neutral-300 hover:border-neutral-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const next = checked
                        ? selectedList.filter((x) => x !== opt)
                        : [...selectedList, opt]
                      setAnswer(field.key, next)
                    }}
                    className="accent-cp-primary"
                  />
                  <span>{opt}</span>
                </label>
              )
            })}
          </div>
        )
      }
      case 'email':
      case 'phone':
      case 'text':
      default:
        return (
          <input
            type={
              field.type === 'email'
                ? 'email'
                : field.type === 'phone'
                  ? 'tel'
                  : 'text'
            }
            value={String(val ?? '')}
            onChange={(e) => setAnswer(field.key, e.target.value)}
            placeholder={field.placeholder || 'Your answer...'}
            className={commonCls}
          />
        )
    }
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl bg-[#141414] border border-[#222] p-6 sm:p-8 space-y-6">
        {loading ? (
          <div className="py-12 text-center space-y-3">
            <ClipboardList
              size={30}
              className="mx-auto text-cp-primary animate-pulse"
            />
            <p className="text-xs text-neutral-400">Loading questionnaire...</p>
          </div>
        ) : loadError || !survey ? (
          <div className="py-10 text-center space-y-3">
            <XCircle size={36} className="mx-auto text-red-400" />
            <h1 className="text-lg font-bold">Survey Unavailable</h1>
            <p className="text-xs text-neutral-400">
              {loadError || 'This survey is inactive or no longer available.'}
            </p>
          </div>
        ) : result ? (
          <div className="py-6 text-center space-y-4">
            {result.disqualified ? (
              <XCircle size={40} className="mx-auto text-amber-400" />
            ) : (
              <CheckCircle2 size={40} className="mx-auto text-cp-success" />
            )}

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold">
                {result.disqualified
                  ? 'Thank You for Your Time'
                  : 'Submission Received'}
              </h1>
              <p className="text-xs text-neutral-400">
                {result.disqualified
                  ? result.disqualifyReason ||
                    'Based on your responses, this service is not currently a fit.'
                  : 'Thank you for completing this questionnaire. Our team has received your responses.'}
              </p>
            </div>

            {(result.scoreTier || result.score > 0) && !result.disqualified && (
              <div className="p-4 rounded-xl bg-[#1A1A1A] border border-[#222] inline-flex flex-col items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cp-primary">
                  <Award size={15} />
                  {result.scoreTier
                    ? `Result: ${result.scoreTier}`
                    : `Score: ${result.score}`}
                </span>
                {result.scoreTier && (
                  <span className="text-[11px] text-neutral-400">
                    Total Score: {result.score}
                  </span>
                )}
              </div>
            )}

            {result.redirectUrl && (
              <div className="pt-2">
                <a
                  href={result.redirectUrl}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cp-primary hover:opacity-90 text-cp-on-primary text-xs font-semibold"
                >
                  Continue <ExternalLink size={13} />
                </a>
              </div>
            )}
          </div>
        ) : showContactStep ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              finalizeSubmission(currentPage?.id)
            }}
            className="space-y-5"
          >
            <div className="space-y-1">
              <h1 className="text-lg font-bold">{survey.title}</h1>
              <p className="text-xs text-neutral-400">
                Final Step — Where should we send your results?
              </p>
            </div>

            {stepError && (
              <p className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-red-300">
                {stepError}
              </p>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="jane@example.com"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">
                  Phone Number (optional)
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+2348012345678"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] text-sm text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#222]">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-neutral-400 hover:text-white"
              >
                <ArrowLeft size={13} /> Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cp-primary hover:opacity-90 text-cp-on-primary text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Responses'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleNextStep} className="space-y-5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-400">
                <span className="uppercase font-bold tracking-wider text-cp-primary">
                  {survey.formType || 'SURVEY'}
                </span>
                {pages.length > 0 && currentPage && (
                  <span>
                    Step{' '}
                    {Math.max(
                      1,
                      pages.findIndex((p) => p.id === currentPage.id) + 1,
                    )}{' '}
                    of {pages.length}
                  </span>
                )}
              </div>
              <h1 className="text-xl font-bold">{survey.title}</h1>
              {survey.description && (
                <p className="text-xs text-neutral-400">{survey.description}</p>
              )}
              {currentPage?.title && (
                <p className="text-sm font-semibold text-neutral-200 pt-2">
                  {currentPage.title}
                </p>
              )}
            </div>

            {stepError && (
              <p className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-red-300">
                {stepError}
              </p>
            )}

            <div className="space-y-4">
              {activeFields.map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-200">
                    {field.label}
                    {field.required && (
                      <span className="text-red-400 ml-1">*</span>
                    )}
                  </label>
                  {renderFieldInput(field)}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#222]">
              {history.length > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-neutral-400 hover:text-white"
                >
                  <ArrowLeft size={13} /> Back
                </button>
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cp-primary hover:opacity-90 text-cp-on-primary text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? 'Continuing...' : 'Continue'}
                <ArrowRight size={14} />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
