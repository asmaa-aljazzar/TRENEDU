// Reuse assessment spacing for quiz results, review cards, and practice questions.
export const assessmentStyles = {
  card: 'min-w-0 rounded-[var(--panel-radius)] border border-[var(--line)] bg-[var(--paper)] px-4 py-[.9rem] shadow-[var(--panel-shadow)]',
  stack: 'grid gap-3',
  result: 'flex flex-wrap items-center justify-between gap-x-4 gap-y-[.55rem] [&_h2]:m-0 [&_h2]:text-[1.1rem]',
  meta: 'mt-[.2rem] mb-0 text-sm text-[var(--muted)]',
  score: 'rounded-[var(--control-radius)] bg-[var(--sand)] px-[.6rem] py-1 text-[.85rem] data-[result=passed]:bg-[var(--success-surface)] data-[result=passed]:text-[var(--success)] data-[result=review]:bg-[var(--warning-surface)] data-[result=review]:text-[var(--warning)]',
  grid: 'm-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] items-start gap-3 p-0',
  choice: 'choice flex cursor-pointer items-start rounded-[var(--control-radius)] border border-[var(--line)] px-[.55rem] py-[.45rem] has-[:checked]:border-[var(--wine)] has-[:checked]:bg-[var(--selected)] [&_input]:mt-[.2rem] [&_input]:shrink-0',
  practice: 'rounded-[var(--control-radius)] border border-[var(--line)] bg-[var(--canvas)] px-[.7rem] pt-[.55rem] pb-[.7rem] [&_legend]:px-0',
};
