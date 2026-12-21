// Tailwind classes for the public instructor biography, reviews, and courses.
const publicProfileStyles = {
  page: 'container w-[min(1184px,calc(100%-2*clamp(20px,3.75vw,48px)))]',
  intro: 'my-5 mb-8 grid grid-cols-[minmax(0,421fr)_minmax(0,725fr)] items-center gap-[clamp(1.25rem,3vw,2.375rem)] max-[680px]:mb-6 max-[680px]:grid-cols-1 max-[680px]:items-start',
  portrait: 'relative grid aspect-[421/387] place-items-center overflow-hidden bg-[var(--sand)] font-[var(--heading-font)] text-[clamp(3rem,9vw,6rem)] leading-none font-bold text-[var(--wine)] max-[680px]:aspect-[4/3] [&_img]:absolute [&_img]:inset-0 [&_img]:h-full [&_img]:w-full [&_img]:object-cover [&_img]:object-[center_42%]',
  bio: '[&_.eyebrow]:mb-[.45rem] [&_h1]:mb-[.85rem] [&_h1]:text-[clamp(2.25rem,4.2vw,3.125rem)] max-[680px]:[&_h1]:mb-[.6rem]',
  description: 'mb-[1.15rem] max-w-[41rem] whitespace-pre-wrap break-words',
  verified: 'mb-[.85rem] inline-flex items-center gap-[.35rem] rounded-[.2rem] bg-[var(--success-surface)] px-[.6rem] py-1 text-xs font-bold text-[var(--success)]',
  rating: 'mb-4 flex w-fit flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--muted)] no-underline hover:text-[var(--wine)] [&_strong]:font-[var(--heading-font)] [&_strong]:text-[2.1875rem] [&_strong]:leading-none [&_strong]:font-bold [&_strong]:text-[var(--wine)]',
  stars: 'relative text-[1.0625rem] tracking-[.08em] text-[var(--line)] [&>span]:absolute [&>span]:top-0 [&>span]:start-0 [&>span]:overflow-hidden [&>span]:whitespace-nowrap [&>span]:text-[var(--wine)]',
  reviews: 'scroll-mt-4 border border-[var(--line)] bg-[var(--paper)] p-[clamp(1rem,2vw,1.5rem)] [&>h2]:mb-1 [&>h2]:text-[1.1875rem] [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0 [&_li]:grid [&_li]:grid-cols-[auto_minmax(0,1fr)_auto] [&_li]:items-start [&_li]:gap-x-3 [&_li]:gap-y-[.65rem] [&_li]:py-[.9rem] [&_li+li]:border-t [&_li+li]:border-[var(--line)] max-[680px]:[&_li]:grid-cols-[auto_minmax(0,1fr)]',
  reviewAvatar: 'grid aspect-square w-9 place-items-center rounded-full bg-[var(--selected)] font-bold text-[var(--wine)]',
  reviewBody: '[&_p]:mt-[.3rem] [&_p]:mb-0 [&_p]:max-w-[47rem] [&_p]:whitespace-pre-wrap [&_p]:break-words',
  reviewHeading: 'flex flex-wrap items-baseline gap-x-[.6rem] [&_time]:text-[.8125rem] [&_time]:text-[var(--muted)]',
  reviewScore: 'whitespace-nowrap bg-[var(--selected)] px-[.4rem] py-[.2rem] text-[.8125rem] font-bold text-[var(--wine-dark)] max-[680px]:col-start-2 max-[680px]:justify-self-start',
  write: 'scroll-mt-4 not-empty:mt-3 not-empty:max-w-[38rem] not-empty:border-t not-empty:border-[var(--line)] not-empty:pt-4 [&_textarea]:resize-y',
  courses: 'mt-8 scroll-mt-4 [&>h2]:mb-4 [&>h2]:text-[clamp(1.4rem,2.5vw,1.875rem)] [&_.cards]:gap-4 [&_.course-card]:rounded-none [&_.course-card]:shadow-none',
};

export default publicProfileStyles;
