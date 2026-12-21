import { Outlet } from 'react-router-dom'
import { Brand } from '../../components/shared/ui'

export function AuthLayout() {
  return <div className="grid min-h-dvh grid-cols-[minmax(0,44%)_minmax(0,1fr)] bg-[var(--canvas)] max-[760px]:grid-cols-1 max-[760px]:grid-rows-[auto_1fr]">
    <a className="button skip-content" href="#auth-content">Skip to account form</a>
    <aside className="relative isolate flex min-w-0 flex-col justify-between overflow-hidden bg-[var(--ink)] text-[var(--paper)] after:absolute after:inset-0 after:-z-1 after:bg-[linear-gradient(180deg,rgb(41_24_33_/_78%),transparent_32%,transparent_50%,rgb(41_24_33_/_98%))] after:content-[''] max-[760px]:after:bg-[rgb(41_24_33_/_65%)]">
      <div className="p-[clamp(1.15rem,3vw,2.25rem)] max-[760px]:px-4 max-[760px]:py-[.85rem] max-[480px]:max-h-[600px]:py-[.55rem]"><Brand className="text-[var(--paper)]! text-[1.5625rem]! max-[760px]:text-[1.375rem]! [&_span]:text-[var(--paper)]!" /></div>
      <img className="absolute inset-0 -z-2 h-full w-full object-cover object-[68%_center] max-[760px]:object-[center_42%]" src="/auth/filmmaker.jpg" alt="" fetchPriority="high" />
      <div className="p-[clamp(1.25rem,4vw,3rem)] max-[760px]:hidden">
        <p className="mb-[.6rem] font-[var(--heading-font)] text-[clamp(2rem,4vw,3.375rem)] leading-[1.02] font-bold tracking-[-.045em] text-inherit">Make something<br />worth watching.</p>
        <span className="text-[.9375rem] text-[var(--selected)]">A creative studio for learning by doing.</span>
      </div>
    </aside>
    <main className="grid min-w-0 place-items-center p-[clamp(1rem,3vw,2.5rem)] max-[760px]:items-start max-[480px]:max-h-[600px]:py-[.6rem]" id="auth-content" tabIndex={-1}>
      <Outlet />
    </main>
  </div>
}
