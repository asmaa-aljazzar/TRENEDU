// Tailwind classes for the responsive course catalog filters and results.
const catalogEntryStyles = {
  page: 'container w-[min(1184px,calc(100%-2*clamp(20px,3.75vw,48px)))] pt-[clamp(1.75rem,2.6vw,2.125rem)] pb-12 [&_.cards]:gap-4',
  heading: '[&_.eyebrow]:mb-[.45rem] [&_h1]:mb-[.35rem] [&_h1]:text-[clamp(2.375rem,4vw,3.1875rem)] [&_h1]:leading-[1.08]',
  intro: 'm-0 text-[var(--muted)] max-[650px]:hidden',
  toolbar: 'mt-[1.05rem] mb-[.8rem] grid grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)_minmax(0,.9fr)_minmax(0,1fr)] items-start gap-x-4 gap-y-[.55rem] text-sm max-[900px]:grid-cols-2 max-[900px]:gap-y-3 max-[650px]:mt-[1.35rem] [&_.dropdown]:mb-0 [&_.dropdown__label]:mb-[.35rem] [&_.dropdown__label]:block [&_.dropdown__label]:text-[.8125rem] [&_.dropdown__label]:font-bold [&_.dropdown__trigger]:min-h-[45px] [&_.dropdown__trigger]:rounded-none',
  search: 'max-[900px]:col-span-full [&_label]:mb-[.35rem] [&_label]:block [&_label]:text-[.8125rem] [&_label]:font-bold',
  searchField: 'flex min-h-[45px] items-stretch border border-[var(--line)] bg-[var(--paper)] focus-within:border-[var(--wine)] [&_input]:m-0 [&_input]:min-w-0 [&_input]:flex-1 [&_input]:border-0 [&_input]:bg-transparent [&_input]:px-3 [&_input]:py-[.55rem] [&_input]:text-[inherit] [&_input:focus-visible]:outline-offset-[-2px] [&_button]:min-h-[43px] [&_button]:w-11 [&_button]:rounded-none [&_button]:border-0 [&_button]:border-s [&_button]:border-[var(--line)] [&_button]:p-0 [&_button]:text-[var(--wine)] [&_button:focus-visible]:outline-offset-[-2px]',
  searchIcon: "relative me-[.12rem] mt-[-.12rem] h-[.72rem] w-[.72rem] rounded-full border-[1.5px] border-current after:absolute after:top-full after:left-full after:h-[1.5px] after:w-[.35rem] after:origin-left after:rotate-45 after:translate-x-[-.11rem] after:translate-y-[-.02rem] after:bg-current after:content-['']",
  sort: 'col-start-4 max-[900px]:col-start-2 [&_.dropdown]:flex [&_.dropdown]:items-center [&_.dropdown]:gap-[.65rem] max-[900px]:[&_.dropdown]:block [&_.dropdown__label]:m-0 [&_.dropdown__label]:shrink-0 max-[900px]:[&_.dropdown__label]:mb-[.35rem]',
  summary: 'col-start-1 col-end-4 row-start-2 row-end-3 flex min-h-11 flex-wrap items-center self-stretch gap-x-4 gap-y-1 text-[.8125rem] font-bold text-[var(--muted)] max-[900px]:col-span-full max-[900px]:row-auto',
  reset: 'min-h-9 px-[.65rem] py-1 text-[.8125rem]',
  empty: 'm-0 border border-[var(--line)] bg-[var(--paper)] p-5',
  recommendations: 'mt-[clamp(1.5rem,3.3vw,2.5rem)] flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border border-[var(--line)] bg-[var(--paper)] px-5 py-[1.15rem] [&_h2]:mb-1 [&_h2]:text-[1.1875rem] [&_p]:m-0 [&_p]:text-[var(--muted)]',
};

export default catalogEntryStyles;
