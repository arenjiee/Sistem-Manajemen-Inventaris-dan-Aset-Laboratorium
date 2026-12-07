'use client'

import { useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'

/**
 * Tombol submit dengan dialog konfirmasi bergaya aplikasi (pengganti window.confirm).
 * Dipakai di dalam <form action={...}> seperti sebelumnya; props tidak berubah.
 */
export default function ConfirmSubmitButton({
  children,
  message = 'Apakah Anda yakin?',
  className = 'text-red-600 hover:underline text-sm',
  pendingText = 'Memproses...',
  confirmText = 'Ya, lanjutkan',
}) {
  const { pending } = useFormStatus()
  const [open, setOpen] = useState(false)
  const btnRef = useRef(null)

  function confirm() {
    setOpen(false)
    btnRef.current?.form?.requestSubmit()
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        disabled={pending}
        onClick={() => setOpen(true)}
        className={`${className} disabled:opacity-50`}
      >
        {pending ? pendingText : children}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-brand-navy/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Konfirmasi"
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-brand-ice/60 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-brand-navy font-medium mb-5">{message}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-xl border border-brand-ice text-brand-navy hover:bg-brand-ice/30"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirm}
                className="px-4 py-2 rounded-xl bg-brand-blue text-white hover:bg-brand-navy"
              >
                {confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
