import { Link } from "@tanstack/react-router";
import { AlertTriangle, X } from "lucide-react";
import { clearViewAs, useViewAs } from "@/lib/dev-mode";

export function DevBanner() {
  const va = useViewAs();
  if (!va) return null;
  return (
    <div className="sticky top-0 z-50 flex items-center justify-between gap-3 border-b border-amber-500/40 bg-amber-500/95 px-4 py-2 text-xs font-medium text-amber-950 shadow-sm">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4" />
        <span className="uppercase tracking-widest">Developer Mode · Testing Session</span>
        <span className="hidden sm:inline">
          — viewing as <strong>{va.label}</strong>
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Link
          to="/admin/dev"
          className="rounded-sm bg-amber-950/10 px-2 py-1 hover:bg-amber-950/20"
        >
          ← Return to Testing Center
        </Link>
        <button
          onClick={() => clearViewAs()}
          className="flex items-center gap-1 rounded-sm bg-amber-950/10 px-2 py-1 hover:bg-amber-950/20"
          aria-label="Exit view-as mode"
        >
          <X className="h-3 w-3" /> Exit
        </button>
      </div>
    </div>
  );
}
