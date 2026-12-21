// Share Tailwind classes between the login and registration panels.
export const authStyles = {
  panel: 'w-full max-w-[28rem] border border-[var(--line)] bg-[var(--paper)] p-[clamp(1rem,3vw,1.75rem)] [&_.heading]:mb-[1.15rem] [&_.heading]:border-0 [&_.heading]:p-0 [&_.eyebrow]:mb-[.35rem] [&_.heading_h1]:m-0 [&_.heading_h1]:text-[clamp(1.95rem,3.25vw,2.625rem)] [&_.heading_h1]:leading-[1.06]',
  form: 'grid gap-[.7rem] [&_label]:m-0 [&_label]:gap-1 [&_label]:text-[.8125rem] [&_label]:font-bold [&_.password-field]:m-0 [&_input]:rounded-none [&_input]:text-sm [&_input]:font-normal [&_.password-field__toggle]:rounded-none',
  passwords: 'grid grid-cols-2 gap-[.7rem] max-[480px]:grid-cols-1',
  submit: 'mt-[.15rem] w-full rounded-none',
  links: 'mt-[.9rem] border-t border-[var(--line)] pt-[.8rem] text-center text-sm [&_a]:font-bold',
};
