'use client'

import { useState, type FormEvent } from 'react'
import { Chapter } from '@/components/site/Chapter'
import { Wing } from '@/components/site/Wing'
import { Wire } from '@/components/site/Wire'
import { Footer } from '@/components/site/Footer'
import { DrawLine } from './DrawLine'
import { FlockSpot } from '@/components/flock/FlockSpot'
import { EMAIL, STUDIO } from '@/lib/projects'

/**
 * There is no backend: submitting writes the message in the visitor's own mail
 * app, and says so instead of pretending it was sent.
 */
export function Contact() {
  const [opened, setOpened] = useState(false)

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const subject = encodeURIComponent(`Message from ${f.get('name')}`)
    const body = encodeURIComponent(`${f.get('message')}\n\n${f.get('name')} (${f.get('email')})`)
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`
    setOpened(true)
  }

  return (
    <Chapter id="contact" sky="violet" label="Contact" className="flex min-h-svh flex-col !px-0 pt-32 text-white">
      <div className="flex-1 px-gutter">
        <FlockSpot form="wires" fit="fill" className="pb-1">
          <Wing lines={['Drop me', 'a line.']} from={62.5} to={150} className="text-[clamp(2.4rem,11.6vw,3.4rem)] md:text-[clamp(3.4rem,10.6vw,12.5rem)]" />
          <div className="pt-24"><Wire perch /></div>
          <DrawLine />
        </FlockSpot>
        <div className="mt-20 grid gap-x-[6vw] gap-y-14 pb-20 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="lead max-w-[24em]">
              Whether you&apos;re a team, a brand or a fellow developer: tell me what you&apos;re building and we&apos;ll take it from there.
            </p>
            <p className="mt-8 text-[clamp(1.15rem,1.9vw,1.7rem)] font-semibold tracking-[-0.02em]">
              <a href={`mailto:${EMAIL}`} className="tlink">{EMAIL}</a>
            </p>
            <p className="mt-8 max-w-[28em]">
              Need a website of your own? I make those at{' '}
              <a href={STUDIO} target="_blank" rel="noopener" className="tlink font-medium">Floor 13</a>, my small web design studio.
            </p>
          </div>

          {opened ? (
            <div role="status" className="self-start">
              <h3 className="text-3xl font-semibold tracking-[-0.02em]">Check your mail app.</h3>
              <p className="lead mt-3 max-w-[24em]">
                Your message is written and ready to send. If nothing opened, use the address on this page.
              </p>
              <button type="button" className="blade blade-night mt-8" onClick={() => setOpened(false)}><span>Write another</span></button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid content-start gap-x-8 gap-y-5 sm:grid-cols-2">
              <label className="block">
                <span className="font-medium">Your name</span>
                <input className="field" name="name" required autoComplete="name" />
              </label>
              <label className="block">
                <span className="font-medium">Your email</span>
                <input className="field" name="email" type="email" required autoComplete="email" />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-medium">What are you building?</span>
                <textarea className="field resize-none" name="message" rows={4} required />
              </label>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
                <button type="submit" className="blade blade-night"><span>Write the email</span></button>
                <p>Opens your mail app, addressed to me.</p>
              </div>
            </form>
          )}
        </div>
      </div>
      <Footer onViolet />
    </Chapter>
  )
}
