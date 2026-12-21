// Reuse profile card and account detail spacing across both columns.
export const profileStyles = {
  card: 'p-[clamp(16px,2.3vw,25px)]! [&_h2]:font-[var(--dashboard-display)] [&_h2]:text-[21px] [&_h2]:leading-[1.2] [&_h2]:font-bold [&_h2]:tracking-[-.035em]',
  details: 'mt-[17px] grid gap-[13px] [&>div]:flex [&>div]:justify-between [&>div]:gap-3 [&_dt]:text-[13px] [&_dt]:text-[var(--dashboard-muted)] [&_dd]:m-0 [&_dd]:min-w-0 [&_dd]:break-words [&_dd]:text-end [&_dd]:font-bold',
  error: 'text-[13px] text-[var(--dashboard-accent-deep)]',
};
