import type { ComponentProps, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

// full class names, so Tailwind keeps them
const tones = { straw: 'blade-straw', ghost: 'blade-ghost', night: 'blade-night' }

/** Button with the logo's slanted cut. Straw is the one action on a screen. */
export function Blade({ href, tone = 'straw', className, children, ...rest }: {
  href: string
  tone?: keyof typeof tones
  children: ReactNode
} & Omit<ComponentProps<'a'>, 'href'>) {
  const external = /^https?:/.test(href)
  const cls = cn('blade', tones[tone], className)
  if (external || href.startsWith('mailto:'))
    return (
      <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        <span>{children}</span>
      </a>
    )
  return (
    <Link href={href} className={cls} {...rest}>
      <span>{children}</span>
    </Link>
  )
}
