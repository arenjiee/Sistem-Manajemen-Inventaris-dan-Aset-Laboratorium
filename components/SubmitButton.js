'use client'

import { useFormStatus } from 'react-dom'

export default function SubmitButton({
  children,
  pendingText = 'Menyimpan...',
  className = 'bg-brand-blue text-white font-medium px-6 py-2 rounded-xl hover:bg-brand-navy transition-colors disabled:opacity-50 shadow-sm',
}) {
  const { pending } = useFormStatus()

  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  )
}
