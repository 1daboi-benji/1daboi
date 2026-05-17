'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import {
  isValidWaitlistEmail,
  normalizeWaitlistEmail,
} from '@/lib/utils/waitlist'
import s from './cta-pill.module.css'

type State = 'collapsed' | 'expanded' | 'submitting' | 'success'

const MAGNETIC_RADIUS = 180
const MAGNETIC_STRENGTH = 0.12

/**
 * Passport-stamp CTA — sharp rectangle, slight rotation, heavy ink.
 * Anti-AI-slop: no rounded pill, no arrow icon. Brand metaphor: real stamp aesthetic.
 * On click: rectangle uncurves to 0deg + expands to email form inline.
 */
export function CtaPill() {
  const [state, setState] = useState<State>('collapsed')
  const [email, setEmail] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)
  const stampRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (state === 'expanded') {
      inputRef.current?.focus()
    }
  }, [state])

  // Magnetic cursor proximity — only when collapsed
  useEffect(() => {
    if (state !== 'collapsed') {
      if (stampRef.current) {
        stampRef.current.style.removeProperty('--magnet-x')
        stampRef.current.style.removeProperty('--magnet-y')
      }
      return undefined
    }
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(hover: none)').matches
    ) {
      return undefined
    }
    const handleMove = (event: MouseEvent) => {
      const stamp = stampRef.current
      if (!stamp) return
      const rect = stamp.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = event.clientX - cx
      const dy = event.clientY - cy
      const dist = Math.hypot(dx, dy)
      if (dist > MAGNETIC_RADIUS) {
        stamp.style.removeProperty('--magnet-x')
        stamp.style.removeProperty('--magnet-y')
        return
      }
      const falloff = 1 - dist / MAGNETIC_RADIUS
      stamp.style.setProperty(
        '--magnet-x',
        `${dx * MAGNETIC_STRENGTH * falloff}px`
      )
      stamp.style.setProperty(
        '--magnet-y',
        `${dy * MAGNETIC_STRENGTH * falloff}px`
      )
    }
    window.addEventListener('mousemove', handleMove, { passive: true })
    return () => {
      window.removeEventListener('mousemove', handleMove)
    }
  }, [state])

  const handleTriggerClick = () => {
    if (state === 'collapsed') setState('expanded')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = normalizeWaitlistEmail(email)
    if (!isValidWaitlistEmail(normalized)) return
    setState('submitting')
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, 800)
    })
    setState('success')
    window.setTimeout(() => {
      setState('collapsed')
      setEmail('')
    }, 2400)
  }

  const isCollapsed = state === 'collapsed'
  const isSuccess = state === 'success'
  const showForm = state === 'expanded' || state === 'submitting'

  return (
    <div ref={stampRef} className={s.stamp} data-state={state}>
      <span className={s.caption} aria-hidden="true">
        Approved for entry
        <span className={s.captionDot} aria-hidden="true" />
        2026
      </span>
      <div className={s.box}>
        <button
          type="button"
          className={s.label}
          onClick={handleTriggerClick}
          aria-label="Join Waitlist"
          aria-expanded={!isCollapsed}
          aria-hidden={!(isCollapsed || isSuccess)}
          tabIndex={isCollapsed || isSuccess ? 0 : -1}
        >
          {isSuccess ? (
            <span className={s.successLabel}>Joined ✓</span>
          ) : (
            'Join Waitlist'
          )}
        </button>

        <form
          onSubmit={handleSubmit}
          className={s.form}
          aria-hidden={!showForm}
        >
          <input
            ref={inputRef}
            name="email"
            type="email"
            autoComplete="email"
            required
            className={s.input}
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={state === 'submitting' || isSuccess}
            tabIndex={showForm ? 0 : -1}
          />
          <button
            type="submit"
            className={s.submit}
            disabled={
              state === 'submitting' ||
              isSuccess ||
              !isValidWaitlistEmail(normalizeWaitlistEmail(email))
            }
            aria-label="Submit"
            tabIndex={showForm ? 0 : -1}
          >
            {state === 'submitting' ? (
              <span className={s.spinner} aria-hidden="true" />
            ) : (
              '✓'
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
