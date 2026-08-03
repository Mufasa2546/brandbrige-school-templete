import { useEffect, useState } from "react";
import type { AppRole } from "@/lib/portal";

const KEY = "bb_dev_view_as_v1";
const EVENT = "bb-view-as-change";

export type ViewAs = { role: AppRole; label: string } | null;

export function getViewAs(): ViewAs {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ViewAs) : null;
  } catch {
    return null;
  }
}

export function setViewAs(v: ViewAs) {
  if (typeof window === "undefined") return;
  if (v) window.localStorage.setItem(KEY, JSON.stringify(v));
  else window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function clearViewAs() {
  setViewAs(null);
}

export function useViewAs(): ViewAs {
  const [v, setV] = useState<ViewAs>(null);
  useEffect(() => {
    setV(getViewAs());
    const on = () => setV(getViewAs());
    window.addEventListener(EVENT, on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener(EVENT, on);
      window.removeEventListener("storage", on);
    };
  }, []);
  return v;
}

export const PORTAL_ROLES: { role: AppRole; label: string; home: string; description: string }[] = [
  { role: "student", label: "Student", home: "/portal/student", description: "Homework, results, attendance" },
  { role: "parent", label: "Parent", home: "/portal/parent", description: "Children, homework tracker, fees" },
  { role: "teacher", label: "Teacher", home: "/portal/teacher", description: "Classes, homework, grading" },
  { role: "registrar", label: "Staff", home: "/portal/staff", description: "Back-office modules" },
  { role: "admissions_officer", label: "Admissions", home: "/portal/staff", description: "Enrolment workflows" },
  { role: "alumni", label: "Alumni", home: "/portal", description: "Alumni community" },
  { role: "school_admin", label: "Administrator", home: "/admin", description: "School CMS + management" },
];
