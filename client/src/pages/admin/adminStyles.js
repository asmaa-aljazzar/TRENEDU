// Shared Tailwind classes for admin management screens.
export const adminStyles = {
  page: 'max-w-[1120px] [&_textarea]:w-full',
  filters: 'flex flex-wrap items-end gap-4 [&>label]:flex-[1_1_12rem] [&>h2]:m-0 [&>h2]:basis-full [&_input]:w-full [&_select]:w-full',
  scroll: 'admin-manage__scroll overflow-x-auto [&_table]:w-full [&_table]:min-w-[580px] [&_table]:border-collapse [&_th]:border-b [&_th]:border-[var(--line)] [&_th]:p-[.8rem] [&_th]:text-left [&_td]:border-b [&_td]:border-[var(--line)] [&_td]:p-[.8rem] [&_td]:text-left [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-[var(--sand)]',
  badge: 'inline-block rounded-full bg-[var(--sand)] px-[.65rem] py-1 text-[.8rem] font-bold capitalize text-[var(--wine)]',
  cards: 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4 [&_.panel]:m-0 [&_.panel]:transition-[transform,box-shadow] [&_textarea]:min-h-20 motion-safe:[&_.panel:hover]:-translate-y-[3px] motion-safe:[&_.panel:hover]:shadow-[var(--raised-shadow)]',
};
