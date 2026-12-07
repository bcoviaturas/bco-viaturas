import type { InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  id: string
}

export function FormField({ label, id, ...resto }: Props) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-black">
        {label}
      </label>
      <input
        id={id}
        className="w-full rounded border border-gray-300 px-3 py-2 text-black focus:border-gray-500 focus:outline-none"
        {...resto}
      />
    </div>
  )
}