'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

export function ContactForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => e.preventDefault()}
    >
      <Input label="Full Name" name="name" type="text" placeholder="Your name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
      <Input label="Email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Subject" name="subject" type="text" placeholder="How can we help?" required value={subject} onChange={(e) => setSubject(e.target.value)} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="text-sm font-medium text-[var(--color-text-secondary)]">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          placeholder="Tell us a bit more…"
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-all duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent resize-none"
        />
      </div>

      <Button type="submit" className="w-full">
        Send Message
      </Button>

      <p className="text-center text-xs text-[var(--color-text-muted)]">
        We usually respond within one business day.
      </p>
    </form>
  )
}
