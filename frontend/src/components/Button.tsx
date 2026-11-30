import type { ButtonHTMLAttributes } from 'react'

export function Button({ children, ...resto }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className="w-full rounded bg-black px-4 py-2 font-medium text-white hover:bg-gray-800 disabled:opacity-50"
      {...resto}
    >
      {children}
    </button>
  )
}