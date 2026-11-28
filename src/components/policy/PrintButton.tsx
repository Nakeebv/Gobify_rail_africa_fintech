"use client";

/** Print affordance for policy pages; the browser owns the print dialog. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex h-9 shrink-0 items-center rounded-ctl border border-rule bg-surface px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-paper-2"
    >
      Print or save as PDF
    </button>
  );
}
