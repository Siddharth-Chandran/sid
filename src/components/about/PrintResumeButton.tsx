'use client';

export function PrintResumeButton() {
  return (
    <button
      type="button"
      className="btn btn-primary no-print"
      onClick={() => window.print()}
    >
      Print / Save Résumé PDF
    </button>
  );
}
