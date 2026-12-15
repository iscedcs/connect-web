"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

interface FiscusPinInputProps {
  value: string
  onChange: (pin: string) => void
  /** Called once, as the fourth digit is typed or pasted. */
  onComplete?: (pin: string) => void
  /** Fiscus's own wrong-PIN message. The dots turn red while it shows. */
  error?: string
  disabled?: boolean
  autoFocus?: boolean
  className?: string
}

const LENGTH = 4

/**
 * The one Fiscus PIN field (docs/specs/one-pin-entry.md in wallet-nest): four
 * dots that fill as digits are typed, digits never shown. Keep this file
 * identical in every app that copies it; the Fiscus website is the source.
 */
export function FiscusPinInput({ value, onChange, onComplete, error, disabled, autoFocus = true, className }: FiscusPinInputProps) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [autoFocus])

  // An empty field after an error (the caller clears it) takes focus back.
  useEffect(() => {
    if (error && value === "") ref.current?.focus()
  }, [error, value])

  const handle = (raw: string) => {
    const next = raw.replace(/\D/g, "").slice(0, LENGTH)
    onChange(next)
    if (next.length === LENGTH) onComplete?.(next)
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative flex justify-center gap-4" onClick={() => ref.current?.focus()}>
        {Array.from({ length: LENGTH }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={cn(
              "h-4 w-4 rounded-full border-2 transition-colors",
              error ? "border-destructive" : "border-primary",
              i < value.length && (error ? "bg-destructive" : "bg-primary"),
            )}
          />
        ))}
        <input
          ref={ref}
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={LENGTH}
          value={value}
          disabled={disabled}
          aria-label="Fiscus PIN, 4 digits"
          aria-describedby="fiscus-pin-count"
          aria-invalid={!!error}
          onChange={(e) => handle(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>
      <p id="fiscus-pin-count" className="sr-only" aria-live="polite">
        {value.length} of {LENGTH} digits entered
      </p>
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
