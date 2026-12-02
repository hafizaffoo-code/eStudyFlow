/**
 * eStudyFlow design system: shared class recipes, so every screen uses the same
 * sizes, radii, colours and interaction states.
 */

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0045F9]';
const base = `inline-flex items-center justify-center gap-1.5 font-semibold transition-colors duration-150 select-none disabled:pointer-events-none disabled:opacity-55 ${focus}`;

export const ui = {
  /** Main action. One per area. */
  btnPrimary: `${base} rounded-xl bg-[#0045F9] text-white hover:bg-[#0036C8] active:bg-[#002FAD] shadow-xs`,
  /** Secondary action on a white surface. */
  btnSecondary: `${base} rounded-xl border border-gray-200 bg-white text-[#17181C] hover:bg-gray-50 hover:border-gray-300 active:bg-gray-100`,
  /** Tinted action, for a highlighted but non-primary choice. */
  btnSoft: `${base} rounded-xl bg-[#EBF0FF] text-[#0045F9] hover:bg-[#DCE5FF] active:bg-[#CCD9FF]`,
  /** Low-emphasis action (Cancel, Close). */
  btnGhost: `${base} rounded-xl text-[#4B5563] hover:bg-gray-100 hover:text-[#17181C] active:bg-gray-200`,
  /** Destructive action. */
  btnDanger: `${base} rounded-xl bg-[#E5484D] text-white hover:bg-[#D13A3F] active:bg-[#B93236]`,
  /** Inline text link styled action. */
  link: `inline-flex items-center gap-1 rounded-md font-semibold text-[#0045F9] hover:text-[#0036C8] hover:underline underline-offset-2 transition-colors ${focus}`,

  sizeSm: 'h-9 px-3 text-xs',
  sizeMd: 'h-10 px-4 text-sm',
  sizeLg: 'h-12 px-6 text-sm',

  /** Square icon-only button. Always pair with aria-label. */
  iconBtn: `inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#6B7280] transition-colors hover:bg-[#EBF0FF] hover:text-[#0045F9] active:bg-[#DCE5FF] disabled:opacity-55 ${focus}`,

  /** Text input, select and textarea. */
  input: 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#17181C] placeholder:text-gray-400 transition-colors hover:border-gray-300 focus:outline-hidden focus:border-[#0045F9] focus:ring-4 focus:ring-[#0045F9]/10 disabled:bg-gray-50 disabled:text-gray-400 aria-[invalid=true]:border-[#E5484D] aria-[invalid=true]:focus:ring-[#E5484D]/10',
  label: 'block text-xs font-semibold text-[#17181C]',
  hint: 'mt-1 text-xs text-[#6B7280]',

  card: 'rounded-2xl border border-gray-100 bg-white shadow-xs',
  /** Card that is itself clickable. */
  cardInteractive: `rounded-2xl border border-gray-100 bg-white shadow-xs text-left transition hover:border-[#0045F9]/30 hover:shadow-sm active:bg-gray-50 ${focus}`,
  iconTile: 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF0FF] text-[#0045F9]',

  /** Filter chip; pair with chipActive / chipIdle. */
  chip: `inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors ${focus}`,
  chipActive: 'bg-[#0045F9] text-white',
  chipIdle: 'border border-gray-200 bg-white text-[#4B5563] hover:border-gray-300 hover:text-[#17181C]',

  alertError: 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800',
  alertWarning: 'rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900',
  alertSuccess: 'rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-800',
  alertInfo: 'rounded-xl border border-blue-100 bg-[#EBF0FF]/60 px-3.5 py-3 text-xs text-[#1E3A8A]',

  emptyState: 'rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-8 text-center text-sm text-[#6B7280]',
} as const;
