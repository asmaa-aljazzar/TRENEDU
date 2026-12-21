// Tailwind groups shared by the instructor course and lesson editors.
export const instructorCourseStyles = {
  builder: 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] items-start gap-5 [&>*]:m-0 [&>*]:min-w-0 [&>*]:scroll-mt-4 [&_fieldset]:grid [&_fieldset]:min-w-0 [&_fieldset]:gap-[.65rem]',
  coverUpload: 'grid min-w-0 gap-2 rounded-[var(--control-radius)] border border-dashed border-[var(--wine)] p-4 [&_label]:m-0 [&_input]:min-w-0 [&_input]:border-0 [&_input]:p-0 [&_input::file-selector-button]:me-3 [&_input::file-selector-button]:cursor-pointer [&_input::file-selector-button]:rounded-[var(--control-radius)] [&_input::file-selector-button]:border-0 [&_input::file-selector-button]:bg-[var(--wine)] [&_input::file-selector-button]:px-4 [&_input::file-selector-button]:py-[.7rem] [&_input::file-selector-button]:font-[inherit] [&_input::file-selector-button]:text-white hover:[&_input::file-selector-button]:bg-[var(--wine-dark)]',
  summary: 'my-4 mb-6 flex flex-wrap items-center gap-4 rounded-[var(--control-radius)] border border-[var(--line)] bg-[var(--canvas)] p-4 [&>div]:min-w-0 [&>div]:flex-[1_1_14rem] [&_h3]:my-[.4rem] [&_h3]:mb-[.6rem] [&_h3]:break-words [&_.actions]:m-0',
  cover: 'w-[min(100%,10rem)]',
  status: 'inline-block rounded-full bg-[var(--sand)] px-[.55rem] py-[.2rem] text-[.8rem] font-bold text-[var(--ink)] data-[status=published]:bg-[var(--success-surface)] data-[status=published]:text-[var(--success)]',
  editor: 'mb-6 rounded-[var(--control-radius)] border border-[var(--line)] p-[clamp(.85rem,3vw,1.25rem)]',
  lessonEditor: 'mt-4 rounded-[var(--control-radius)] border border-[var(--line)] bg-[var(--canvas)] p-[clamp(.85rem,3vw,1.25rem)]',
  lessonRow: '[&>span]:min-w-0 [&>span]:break-words [&_.actions]:m-0',
};
