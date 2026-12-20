// Tailwind classes for the instructor dashboard and its responsive cards.
const instructorAnalyticsStyles = {
  dashboard: 'mx-auto w-full max-w-[84rem] p-[clamp(1rem,2.8vw,2.5rem)]',
  hero: 'relative isolate grid min-h-64 grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] overflow-hidden rounded-[var(--panel-radius)] bg-[var(--ink)] text-[var(--paper)] shadow-[var(--raised-shadow)] max-[35rem]:grid-cols-1 [&_h1]:mb-[.65rem] [&_h1]:text-[clamp(2.25rem,4.5vw,4rem)] [&_h1]:leading-none [&_p]:max-w-[32ch] [&_p]:text-[var(--sand)] [&_a:focus-visible]:outline-[var(--paper)]',
  heroContent: 'z-1 self-center p-[clamp(1.4rem,4vw,3rem)]',
  kicker: 'mb-[.8rem] font-mono text-[.72rem] leading-[1.3] uppercase tracking-[.11em] text-[#f1bccb]!',
  heroPhoto: "relative bg-[url('/student-dashboard/filmmaking.jpg')] bg-center bg-cover before:absolute before:inset-0 before:bg-[linear-gradient(90deg,var(--ink),transparent_36%)] before:content-[''] after:absolute after:inset-[1.15rem] after:border after:border-[rgb(255_249_241_/_50%)] after:border-s-0 after:content-[''] max-[35rem]:min-h-28 max-[35rem]:before:bg-[linear-gradient(180deg,var(--ink),transparent_46%)] max-[35rem]:after:border-s",
  shortcuts: 'my-4 grid grid-cols-3 gap-3 p-0 max-[62rem]:grid-cols-1 max-[62rem]:gap-[.45rem]',
  metrics: 'm-0 grid list-none grid-cols-3 gap-3 p-0 max-[62rem]:grid-cols-1',
  shortcut: 'grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[.65rem] rounded-[var(--panel-radius)] border border-[var(--line)] bg-[var(--paper)] p-[.8rem] text-[var(--ink)] no-underline transition-[border-color,background,box-shadow] hover:border-[var(--wine)] hover:bg-[#fffcf8] hover:shadow-[var(--panel-shadow)] [&_strong]:block [&_strong]:font-[var(--heading-font)] [&_strong]:text-[.95rem] [&_strong]:leading-[1.25] [&_strong]:font-bold [&_small]:block [&_small]:text-[.77rem] [&_small]:text-[var(--muted)] [&>svg]:text-[var(--wine)]',
  metric: 'grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[.65rem] rounded-[var(--panel-radius)] border border-[var(--line)] bg-[var(--paper)] p-[.8rem] text-[var(--ink)] no-underline transition-[border-color,background,box-shadow] hover:border-[var(--wine)] hover:bg-[#fffcf8] hover:shadow-[var(--panel-shadow)] [&_strong]:block [&_strong]:font-[var(--heading-font)] [&_strong]:text-[1.8rem] [&_strong]:leading-[1.1] [&_strong]:font-bold [&_strong]:tabular-nums [&>svg]:text-[var(--wine)]',
  metricLabel: 'block text-[.77rem] text-[var(--muted)]',
  icon: 'grid h-9 w-9 place-items-center rounded-[var(--control-radius)] bg-[var(--selected)] text-[var(--wine)]',
  section: 'mt-6 mb-4',
  sectionHeading: 'mb-[.65rem] flex flex-wrap items-baseline justify-between gap-x-4 gap-y-[.35rem] border-b border-[var(--line)] pb-2 [&_h2]:m-0',
  textLink: 'inline-flex items-center justify-self-start gap-[.4rem] text-sm font-bold text-[var(--wine)]',
  charts: 'gap-3!',
};

export default instructorAnalyticsStyles;
