import { Download } from "lucide-react";

function ResetIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export default function Header({ onReset, onExport }) {
  const handleReset = () => {
    if (typeof onReset === "function") {
      onReset();
      return;
    }

    window.location.reload();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none">
              <path d="M12 2.75 4.5 6v5.5c0 4.7 3.2 8.15 7.5 9.75 4.3-1.6 7.5-5.05 7.5-9.75V6L12 2.75Z" stroke="currentColor" strokeWidth="1.6" />
              <path d="m13.3 6.8-4 5h2.9l-1 5.2 4.2-6h-3l.9-4.2Z" fill="currentColor" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-wide text-slate-100 sm:text-base">
              GridGuard <span className="font-normal text-slate-400">— DIS04 Dependency Analyzer</span>
            </h1>
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500">Metro Sector Alpha · Synthetic city model</p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-amber-200 sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
            SIMULATION ONLY — Not for live emergency guidance
          </span>
          <button
            type="button"
            onClick={onExport}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3 py-2 text-xs font-medium text-cyan-100 transition hover:border-cyan-300/50 hover:bg-cyan-400/15 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
            aria-label="Export impact report as JSON"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">Export Impact Report</span>
            <span className="sm:hidden">Export</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
          >
            <ResetIcon />
            <span className="hidden sm:inline">Reset Grid</span>
            <span className="sm:hidden">Reset</span>
          </button>
        </div>
      </div>
    </header>
  );
}
