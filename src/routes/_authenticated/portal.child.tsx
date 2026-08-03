import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardHeader } from "@/components/portal/DashboardKit";
import { useSchool } from "@/lib/school-hook";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/portal/child")({
  component: ChildOverview,
});

type Child = {
  id: string;
  first_name: string;
  last_name: string;
  admission_number: string | null;
  class_id: string | null;
  classes?: { name: string | null } | null;
};

const TABS = [
  "Attendance",
  "Results",
  "Homework",
  "Timetable",
  "Fees",
  "Library",
  "Transport",
  "Messages",
] as const;
type Tab = (typeof TABS)[number];

function ChildOverview() {
  const school = useSchool();
  const [children, setChildren] = useState<Child[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("Attendance");
  const [data, setData] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const active = useMemo(() => children.find((c) => c.id === pick) ?? null, [children, pick]);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: rows } = await supabase
        .from("guardians")
        .select("students:students(id, first_name, last_name, admission_number, class_id, classes(name))")
        .eq("school_id", school.id)
        .eq("parent_user_id", u.user.id);
      const kids = (rows ?? []).map((r: any) => r.students).filter(Boolean) as Child[];
      setChildren(kids);
      setPick(kids[0]?.id ?? null);
    })();
  }, [school.id]);

  useEffect(() => {
    if (!active) return;
    setLoading(true);
    (async () => {
      const sid = active.id;
      const cid = active.class_id;
      const [att, marks, hw, subs, tt, inv, pay, loans, tAssign, msgs] = await Promise.all([
        supabase.from("attendance").select("date, status, note").eq("school_id", school.id).eq("student_id", sid).order("date", { ascending: false }).limit(60),
        supabase.from("marks").select("score, remark, assessments:assessments(name, kind, max_score, weight, date, terms:terms(name), subjects:subjects(name))").eq("school_id", school.id).eq("student_id", sid),
        cid ? supabase.from("homework").select("id, title, due_date, subjects:subjects(name)").eq("school_id", school.id).eq("class_id", cid).order("due_date", { ascending: false, nullsFirst: false }).limit(30) : Promise.resolve({ data: [] as any[] }),
        supabase.from("homework_submissions").select("homework_id, status, score, feedback, submitted_at, homework:homework_id!inner(school_id)").eq("homework.school_id", school.id).eq("student_id", sid),
        cid ? supabase.from("timetable_slots").select("day_of_week, start_time, end_time, room, subjects:subjects(name), staff:teacher_id(name)").eq("school_id", school.id).eq("class_id", cid).order("day_of_week").order("start_time") : Promise.resolve({ data: [] as any[] }),
        supabase.from("invoices").select("invoice_number, status, total, balance, currency, issued_on, due_on").eq("school_id", school.id).eq("student_id", sid).order("issued_on", { ascending: false }),
        supabase.from("payments").select("amount, currency, method, reference, paid_on").eq("school_id", school.id).eq("student_id", sid).order("paid_on", { ascending: false }),
        supabase.from("library_loans").select("borrowed_on, due_on, returned_on, library_books:book_id(title, author)").eq("school_id", school.id).eq("student_id", sid).order("borrowed_on", { ascending: false }),
        supabase.from("transport_assignments").select("transport_routes:route_id(name, driver_name, vehicle_reg), transport_stops:stop_id(name, pickup_time)").eq("school_id", school.id).eq("student_id", sid),
        supabase.from("messages").select("subject, body, created_at, read_at").eq("school_id", school.id).order("created_at", { ascending: false }).limit(20),
      ]);
      const subMap = new Map<string, any>();
      (subs.data ?? []).forEach((s: any) => subMap.set(s.homework_id, s));
      setData({
        attendance: att.data ?? [],
        marks: marks.data ?? [],
        homework: (hw.data ?? []).map((h: any) => ({ ...h, submission: subMap.get(h.id) ?? null })),
        timetable: tt.data ?? [],
        invoices: inv.data ?? [],
        payments: pay.data ?? [],
        loans: loans.data ?? [],
        transport: tAssign.data ?? [],
        messages: msgs.data ?? [],
      });
      setLoading(false);
    })();
  }, [pick, school.id]);

  const attStats = useMemo(() => {
    const rows = data.attendance ?? [];
    const total = rows.length;
    const present = rows.filter((r: any) => r.status === "present").length;
    return { total, present, rate: total ? Math.round((present / total) * 100) : 0 };
  }, [data]);

  const subjectAverages = useMemo(() => {
    const rows = (data.marks ?? []) as any[];
    const map = new Map<string, { total: number; count: number }>();
    rows.forEach((m) => {
      const name = m.assessments?.subjects?.name ?? "—";
      const pct = m.score != null && m.assessments?.max_score ? (m.score / m.assessments.max_score) * 100 : null;
      if (pct == null) return;
      const cur = map.get(name) ?? { total: 0, count: 0 };
      cur.total += pct; cur.count += 1; map.set(name, cur);
    });
    return Array.from(map.entries()).map(([name, v]) => ({ name, avg: Math.round(v.total / v.count) }));
  }, [data]);

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div>
      <DashboardHeader eyebrow="Family" title="Child overview" subtitle="Monitor each child's school life." />

      {children.length === 0 ? (
        <p className="text-muted-foreground">No children linked to your account yet.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {children.map((c) => (
              <button
                key={c.id}
                onClick={() => setPick(c.id)}
                className={`rounded-sm border px-4 py-2 text-sm transition ${
                  pick === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-accent"
                }`}
              >
                <span className="font-medium">{c.first_name} {c.last_name}</span>
                <span className="ml-2 text-xs opacity-70">{c.classes?.name ?? "—"}</span>
              </button>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap gap-1 border-b border-border">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3 py-2 text-xs uppercase tracking-widest transition ${
                  tab === t ? "border-b-2 border-primary text-primary" : "text-muted-foreground hover:text-primary"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {loading ? (
            <LoadingBlock className="py-6" />
          ) : (
            <div className="rounded-sm border border-border bg-card p-6">
              {tab === "Attendance" && (
                <div>
                  <div className="mb-4 grid gap-3 sm:grid-cols-3">
                    <Stat label="Present rate" value={`${attStats.rate}%`} />
                    <Stat label="Present days" value={attStats.present} />
                    <Stat label="Recorded" value={attStats.total} />
                  </div>
                  <Table headers={["Date", "Status", "Note"]} rows={(data.attendance ?? []).map((r: any) => [r.date, r.status, r.note ?? ""])} />
                </div>
              )}
              {tab === "Results" && (
                <div>
                  <h3 className="mb-2 font-serif text-lg text-primary">Subject averages</h3>
                  <Table headers={["Subject", "Average"]} rows={subjectAverages.map((s) => [s.name, `${s.avg}%`])} />
                  <h3 className="mb-2 mt-6 font-serif text-lg text-primary">Assessments</h3>
                  <Table
                    headers={["Subject", "Assessment", "Kind", "Term", "Score", "Remark"]}
                    rows={(data.marks ?? []).map((m: any) => [
                      m.assessments?.subjects?.name ?? "—",
                      m.assessments?.name ?? "—",
                      m.assessments?.kind ?? "—",
                      m.assessments?.terms?.name ?? "—",
                      m.score != null ? `${m.score}/${m.assessments?.max_score}` : "—",
                      m.remark ?? "",
                    ])}
                  />
                </div>
              )}
              {tab === "Homework" && (
                <Table
                  headers={["Subject", "Title", "Due", "Status", "Score", "Feedback"]}
                  rows={(data.homework ?? []).map((h: any) => [
                    h.subjects?.name ?? "—",
                    h.title,
                    h.due_date ?? "—",
                    h.submission?.status ?? "not submitted",
                    h.submission?.score ?? "—",
                    h.submission?.feedback ?? "",
                  ])}
                />
              )}
              {tab === "Timetable" && (
                <div className="space-y-4">
                  {days.map((d, i) => {
                    const slots = (data.timetable ?? []).filter((s: any) => s.day_of_week === i);
                    if (!slots.length) return null;
                    return (
                      <div key={d}>
                        <h3 className="mb-2 font-serif text-lg text-primary">{d}</h3>
                        <Table
                          headers={["Time", "Subject", "Room"]}
                          rows={slots.map((s: any) => [`${s.start_time}–${s.end_time}`, s.subjects?.name ?? "—", s.room ?? "—"])}
                        />
                      </div>
                    );
                  })}
                  {(data.timetable ?? []).length === 0 && <p className="text-sm text-muted-foreground">No timetable published.</p>}
                </div>
              )}
              {tab === "Fees" && (
                <div>
                  <h3 className="mb-2 font-serif text-lg text-primary">Invoices</h3>
                  <Table
                    headers={["Invoice", "Issued", "Due", "Total", "Balance", "Status"]}
                    rows={(data.invoices ?? []).map((i: any) => [i.invoice_number, i.issued_on, i.due_on ?? "—", `${i.currency} ${i.total}`, `${i.currency} ${i.balance}`, i.status])}
                  />
                  <h3 className="mb-2 mt-6 font-serif text-lg text-primary">Payments</h3>
                  <Table
                    headers={["Paid on", "Amount", "Method", "Reference"]}
                    rows={(data.payments ?? []).map((p: any) => [p.paid_on, `${p.currency} ${p.amount}`, p.method, p.reference ?? "—"])}
                  />
                </div>
              )}
              {tab === "Library" && (
                <Table
                  headers={["Book", "Author", "Borrowed", "Due", "Returned"]}
                  rows={(data.loans ?? []).map((l: any) => [l.library_books?.title ?? "—", l.library_books?.author ?? "—", l.borrowed_on, l.due_on ?? "—", l.returned_on ?? "—"])}
                />
              )}
              {tab === "Transport" && (
                <Table
                  headers={["Route", "Driver", "Vehicle", "Stop", "Pickup"]}
                  rows={(data.transport ?? []).map((t: any) => [t.transport_routes?.name ?? "—", t.transport_routes?.driver_name ?? "—", t.transport_routes?.vehicle_reg ?? "—", t.transport_stops?.name ?? "—", t.transport_stops?.pickup_time ?? "—"])}
                />
              )}
              {tab === "Messages" && (
                <Table
                  headers={["Date", "Subject", "Message"]}
                  rows={(data.messages ?? []).map((m: any) => [new Date(m.created_at).toLocaleDateString(), m.subject ?? "—", m.body])}
                />
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-sm border border-border bg-parchment p-4">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-1 font-serif text-2xl text-primary">{value}</p>
    </div>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No records.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground">
          <tr>{headers.map((h) => <th key={h} className="pb-2 pr-4">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-border">
              {r.map((c, j) => <td key={j} className="py-2 pr-4">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
