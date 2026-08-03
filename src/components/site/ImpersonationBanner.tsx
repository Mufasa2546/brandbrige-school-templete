import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { getImpersonation, clearImpersonation, type ImpersonationState } from "@/lib/tenant-switch";
import { ShieldAlert } from "lucide-react";

/** Sticky banner shown when a super admin is impersonating a school administrator. */
export function ImpersonationBanner() {
  const [state, setState] = useState<ImpersonationState>(null);

  useEffect(() => {
    setState(getImpersonation());
    const on = () => setState(getImpersonation());
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);

  if (!state) return null;

  async function stop() {
    await clearImpersonation();
    window.location.href = "/brandbridge";
  }

  return (
    <div className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 border-b border-amber-500/60 bg-amber-500 px-4 py-2 text-center text-xs font-medium text-amber-950 shadow-sm">
      <ShieldAlert className="h-4 w-4" />
      <span>
        You are currently impersonating <strong>{state.name}</strong> Administrator.
      </span>
      <Link to="/admin" className="rounded-sm bg-amber-950/10 px-2 py-1 uppercase tracking-widest hover:bg-amber-950/20">
        Admin Dashboard
      </Link>
      <button onClick={stop} className="rounded-sm bg-amber-950 px-2.5 py-1 uppercase tracking-widest text-amber-50 hover:bg-amber-900">
        Return to Super Admin
      </button>
    </div>
  );
}
