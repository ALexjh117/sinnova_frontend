import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Navigate } from 'react-router-dom'
import { ESTADO } from '@/lib/estado'
import { useSession } from '@/lib/session'
import type { EventoEstado } from '@/types/account'

export const fieldClass =
  'w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-3 text-base font-medium text-neutral-900 outline-none transition focus:border-red-sinova/40 focus:bg-white focus:ring-4 focus:ring-red-sinova/10'

export function PanelCard({ children }: { children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
      {children}
    </section>
  )
}

export function Notice({ error, ok }: { error?: string | null; ok?: string | null }) {
  return (
    <>
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert">
          {error}
        </p>
      )}
      {ok && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{ok}</p>}
    </>
  )
}

export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-neutral-700">{label}</span>
      {children}
    </label>
  )
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TextInput(props, ref) {
    return <input {...props} ref={ref} className={props.className ?? fieldClass} />
  },
)

export function AreaInput(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${fieldClass} min-h-24 resize-y`} />
}

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={fieldClass} />
}

export function PrimaryButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 touch-manipulation items-center justify-center rounded-full bg-red-sinova px-4 py-2.5 text-sm font-bold text-white transition select-none hover:bg-red-dark active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  )
}

export function GhostButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 touch-manipulation items-center justify-center rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-sm font-bold text-neutral-800 transition select-none hover:bg-neutral-50 active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  )
}

export function EstadoPill({ estado }: { estado: EventoEstado }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ESTADO[estado].className}`}>
      {ESTADO[estado].label}
    </span>
  )
}

export function SoloAdmin({ children }: { children: ReactNode }) {
  const { user } = useSession()
  if (user && !user.isAdmin) return <Navigate to="/panel" replace />
  return children
}

export function CrudSteps<T extends string>({
  steps,
  value,
  onChange,
}: {
  steps: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {steps.map((step) => {
        const active = step.id === value
        return (
          <button
            key={step.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(step.id)}
            className={
              active
                ? 'rounded-full bg-red-sinova px-4 py-2.5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-sinova'
                : 'rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-sm font-bold text-neutral-800 transition hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-sinova'
            }
          >
            {step.label}
          </button>
        )
      })}
    </div>
  )
}

export function PageGrid({
  title,
  actions,
  steps,
  metrics,
  notice,
  toolbar,
  form,
  children,
  footer,
}: {
  title?: string
  actions?: ReactNode
  steps?: ReactNode
  metrics?: { label: string; value: string }[]
  notice?: ReactNode
  toolbar?: ReactNode
  form?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="space-y-4">
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">{title}</h2>}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {steps}
      {notice}
      {metrics && metrics.length > 0 && (
        <section className="grid overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:grid-cols-3">
          {metrics.map((item) => (
            <div key={item.label} className="border-neutral-100 px-5 py-4 sm:border-l sm:first:border-l-0">
              <p className="text-xs font-semibold text-neutral-500">{item.label}</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums">{item.value}</p>
            </div>
          ))}
        </section>
      )}
      <section className="overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
        {(toolbar || form) && (
          <div className={`space-y-4 px-4 py-4 ${children ? 'border-b border-neutral-100' : ''}`}>
            {toolbar}
            {form}
          </div>
        )}
        {children}
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-100 px-4 py-3">
            {footer}
          </footer>
        )}
      </section>
    </div>
  )
}

export function DataTable({ heads, children }: { heads: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
        <thead className="bg-[#fdecef] text-xs font-bold tracking-wide text-neutral-500">
          <tr>
            {heads.map((head) => (
              <th key={head} className="px-4 py-3 font-bold">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">{children}</tbody>
      </table>
    </div>
  )
}

export function Td({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle font-medium text-neutral-800 ${className}`}>{children}</td>
}
