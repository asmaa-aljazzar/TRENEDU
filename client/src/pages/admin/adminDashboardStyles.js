// Tailwind classes for the admin dashboard panels and charts.
const statStrong = '[&_strong]:font-[var(--heading-font)] [&_strong]:text-[clamp(1.5rem,2.7vw,2.25rem)] [&_strong]:leading-none [&_strong]:font-bold [&_strong]:tabular-nums [&_strong]:text-[var(--ink)]';

const adminDashboardStyles = {
  dashboard: 'mx-auto max-w-[88rem] p-[clamp(1rem,2.7vw,2.5rem)]',
  hero: 'relative isolate grid min-h-64 grid-cols-[1.3fr_1fr] overflow-hidden rounded-[var(--panel-radius)] border border-[#4f2a42] bg-[#281923] text-[var(--paper)] shadow-[var(--raised-shadow)] max-[38rem]:grid-cols-1 [&_h1]:max-w-[14ch] [&_h1]:text-[clamp(2.35rem,4.5vw,4.15rem)] [&_h1]:leading-[.99] [&_a:focus-visible]:outline-[var(--paper)]',
  heroContent: 'z-1 self-center p-[clamp(1.5rem,3.5vw,3.25rem)]',
  kicker: 'mb-4 flex items-center gap-[.55rem] font-mono text-[.72rem] leading-[1.3] uppercase tracking-[.13em] text-[#f7c3d6]!',
  heroActions: 'flex flex-wrap items-center gap-x-4 gap-y-[.65rem]',
  heroLink: 'inline-flex items-center gap-[.35rem] py-2 text-sm font-bold text-[var(--paper)] hover:text-[#f7c3d6]',
  shot: "relative bg-[url('/student-dashboard/editing.jpg')] bg-[position:66%_center] bg-cover before:absolute before:inset-0 before:bg-[linear-gradient(90deg,#281923,transparent_44%)] before:content-[''] after:absolute after:inset-[1.1rem] after:border after:border-[rgb(255_249_241_/_85%)] after:opacity-85 after:content-[''] max-[38rem]:min-h-28 max-[38rem]:before:bg-[linear-gradient(180deg,#281923,transparent_55%)]",
  metrics: 'my-4 grid grid-cols-4 gap-3 max-[62rem]:grid-cols-2',
  metric: `min-w-0 rounded-[var(--panel-radius)] border border-[var(--line)] bg-[var(--paper)] p-[clamp(.75rem,1.8vw,1.15rem)] shadow-[var(--panel-shadow)] [&_dt]:flex [&_dt]:items-center [&_dt]:gap-2 [&_dt]:text-[.825rem] [&_dt]:leading-[1.2] [&_dt]:font-bold [&_dd]:mt-[.65rem] [&_dd]:mb-0 [&_dd]:grid [&_dd]:gap-1 [&_dd]:text-[.78rem] [&_dd]:text-[var(--muted)] ${statStrong}`,
  icon: 'grid h-8 w-8 shrink-0 place-items-center rounded-[var(--control-radius)] bg-[var(--selected)] text-[var(--wine)]',
  analytics: 'grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-4 max-[62rem]:grid-cols-1 max-[62rem]:gap-0',
  panel: 'mb-4 min-w-0 rounded-[var(--panel-radius)] border border-[var(--line)] bg-[var(--paper)] p-[clamp(1rem,2vw,1.5rem)] shadow-[var(--panel-shadow)] [&_h2]:mt-0 [&_h2]:mb-1 [&_p]:text-[.84rem]',
  panelHeader: 'mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2 [&_p]:mb-0',
  period: 'flex gap-[.15rem] rounded-[var(--control-radius)] border border-[var(--line)] bg-[var(--canvas)] p-[.2rem] [&_button]:min-h-8 [&_button]:border [&_button]:border-transparent [&_button]:bg-transparent [&_button]:px-[.55rem] [&_button]:py-1 [&_button]:text-xs [&_button]:text-[var(--muted)] [&_button:hover]:bg-[var(--selected)] [&_button:hover]:text-[var(--wine)] [&_button[aria-pressed=true]]:border-[var(--line)] [&_button[aria-pressed=true]]:bg-[var(--paper)] [&_button[aria-pressed=true]]:text-[var(--wine)] [&_button[aria-pressed=true]]:shadow-[var(--panel-shadow)]',
  summary: `my-4 flex flex-wrap items-baseline gap-[.45rem] ${statStrong}`,
  registrationChart: 'm-0 grid auto-cols-fr grid-flow-col list-none gap-[clamp(.25rem,1vw,.85rem)] p-0 [&_li]:grid [&_li]:min-w-0 [&_li]:gap-[.2rem] [&_li]:break-words [&_li]:text-center [&_li]:text-xs [&_li>span:last-child]:text-[var(--muted)]',
  column: 'flex h-28 items-end justify-center border-b border-[var(--line)] bg-[repeating-linear-gradient(to_top,transparent_0_calc(25%-1px),var(--canvas)_calc(25%-1px)_25%)]',
  columnFill: 'w-[min(62%,2.75rem)] h-[var(--bar-size)] rounded-t-[.3rem] bg-[linear-gradient(#bd607e,var(--wine-dark))]',
  satisfaction: `mb-4 flex flex-wrap gap-x-5 gap-y-[.7rem] rounded-[var(--control-radius)] bg-[var(--selected)] p-3 [&_p]:m-0 [&_p]:grid [&_p]:gap-1 ${statStrong} [&_strong]:text-[var(--wine-dark)]`,
  ratings: 'm-0 grid list-none gap-[.4rem] p-0 [&_li]:grid [&_li]:grid-cols-[2.1rem_1fr_auto] [&_li]:items-center [&_li]:gap-[.65rem] [&_li]:text-[.825rem] [&_li>span:first-child]:text-[var(--wine-dark)]',
  ratingTrack: 'block h-[.55rem] overflow-hidden rounded-2xl bg-[var(--sand)] [&>span]:block [&>span]:h-full [&>span]:w-[var(--bar-size)] [&>span]:rounded-[inherit] [&>span]:bg-[var(--wine)]',
  empty: 'rounded-[var(--control-radius)] bg-[var(--canvas)] p-[.7rem]',
  srOnly: 'sr-only',
};

export default adminDashboardStyles;
