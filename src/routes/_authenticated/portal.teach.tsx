import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/_authenticated/portal/teach")({
  component: TeachPage,
});

type Assignment = { id: string; class_id: string; subject_id: string; classes: { id: string; name: string; class_teacher_id: string | null } | null; subjects: { id: string; name: string } | null };
type Student = { id: string; first_name: string; last_name: string; student_number: string };

function TeachPage() {
  const s = useSchool();
  const [uid, setUid] = useState<string | null>(null);
  const [assigns, setAssigns] = useState<Assignment[]>([]);
  const [pickedAssign, setPickedAssign] = useState<string | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [tab, setTab] = useState<"attendance" | "marks">("attendance");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attStatus, setAttStatus] = useState<Record<string, string>>({});
  const [assessments, setAssessments] = useState<{ id: string; name: string; max_score: number }[]>([]);
  const [pickedAssessment, setPickedAssessment] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [newAssess, setNewAssess] = useState({ name: "", max_score: 100, kind: "test", date: "" });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null));
  }, []);

  useEffect(() => {
    if (!uid) return;
    supabase.from("teacher_assignments")
      .select("id, class_id, subject_id, classes:classes(id,name,class_teacher_id), subjects:subjects(id,name)")
      .eq("teacher_id", uid).eq("school_id", s.id)
      .then(({ data }) => setAssigns((data as any) ?? []));
  }, [uid, s.id]);

  const currentAssign = useMemo(() => assigns.find((a) => a.id === pickedAssign) ?? null, [assigns, pickedAssign]);
  const isClassTeacher = !!(currentAssign && uid && currentAssign.classes?.class_teacher_id === uid);

  useEffect(() => {
    if (!currentAssign) { setStudents([]); return; }
    supabase.from("students").select("id, first_name, last_name, student_number")
      .eq("class_id", currentAssign.class_id).eq("school_id", s.id).eq("status", "active")
      .order("last_name")
      .then(({ data }) => setStudents((data as Student[]) ?? []));
  }, [currentAssign, s.id]);

  useEffect(() => {
    if (!currentAssign || tab !== "attendance") return;
    supabase.from("attendance").select("student_id, status")
      .eq("class_id", currentAssign.class_id).eq("date", date)
      .then(({ data }) => {
        const map: Record<string, string> = {};
        (data ?? []).forEach((r: any) => { map[r.student_id] = r.status; });
        setAttStatus(map);
      });
  }, [currentAssign, date, tab]);

  useEffect(() => {
    if (!currentAssign || tab !== "marks") return;
    supabase.from("assessments").select("id, name, max_score")
      .eq("class_id", currentAssign.class_id).eq("subject_id", currentAssign.subject_id)
      .order("date", { ascending: false })
      .then(({ data }) => setAssessments((data as any) ?? []));
  }, [currentAssign, tab]);

  useEffect(() => {
    if (!pickedAssessment) { setScores({}); return; }
    supabase.from("marks").select("student_id, score").eq("assessment_id", pickedAssessment)
      .then(({ data }) => {
        const map: Record<string, string> = {};
        (data ?? []).forEach((r: any) => { map[r.student_id] = r.score?.toString() ?? ""; });
        setScores(map);
      });
  }, [pickedAssessment]);

  async function saveAttendance() {
    if (!currentAssign) return;
    setMsg(null);
    const rows = students.map((st) => ({
      school_id: s.id, student_id: st.id, class_id: currentAssign.class_id,
      date, status: attStatus[st.id] ?? "present", marked_by: uid,
    }));
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
    setMsg(error ? error.message : "Attendance saved.");
  }

  async function createAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!currentAssign) return;
    const { data, error } = await supabase.from("assessments").insert({
      school_id: s.id, class_id: currentAssign.class_id, subject_id: currentAssign.subject_id,
      name: newAssess.name, kind: newAssess.kind, max_score: newAssess.max_score,
      date: newAssess.date || null, created_by: uid,
    }).select("id, name, max_score").single();
    if (error) { setMsg(error.message); return; }
    setAssessments([data as any, ...assessments]);
    setPickedAssessment((data as any).id);
    setNewAssess({ name: "", max_score: 100, kind: "test", date: "" });
  }

  async function saveMarks() {
    if (!pickedAssessment) return;
    const rows = students
      .filter((st) => scores[st.id] !== undefined && scores[st.id] !== "")
      .map((st) => ({
        school_id: s.id, assessment_id: pickedAssessment, student_id: st.id,
        score: Number(scores[st.id]), entered_by: uid,
      }));
    if (!rows.length) { setMsg("Enter at least one score."); return; }
    const { error } = await supabase.from("marks").upsert(rows, { onConflict: "assessment_id,student_id" });
    setMsg(error ? error.message : "Marks saved.");
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Teaching</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">My classes</h1>
      <span className="my-4 block gold-rule" />

      {assigns.length === 0 ? (
        <p className="text-muted-foreground">You have no class or subject assignments yet.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {assigns.map((a) => (
              <button key={a.id} onClick={() => { setPickedAssign(a.id); setPickedAssessment(null); }}
                className={`rounded-sm border px-3 py-2 text-sm ${pickedAssign === a.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
                {a.classes?.name} · {a.subjects?.name}
              </button>
            ))}
          </div>

          {currentAssign && (
            <div className="mt-6 rounded-sm border border-border bg-card p-6">
              <div className="mb-4 flex gap-2 border-b border-border">
                {isClassTeacher && (
                  <button onClick={() => setTab("attendance")} className={`px-3 py-2 text-sm ${tab === "attendance" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}>Attendance</button>
                )}
                <button onClick={() => setTab("marks")} className={`px-3 py-2 text-sm ${tab === "marks" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}>Marks</button>
              </div>

              {tab === "attendance" && isClassTeacher && (
                <div>
                  <div className="mb-4 flex items-center gap-3">
                    <label className="text-xs uppercase tracking-widest text-secondary">Date</label>
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
                      className="rounded-sm border border-input bg-background px-3 py-1.5 text-sm" />
                    <button onClick={saveAttendance} className="ml-auto rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground">Save</button>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground">
                      <tr><th className="pb-2">Student</th><th className="pb-2">Status</th></tr>
                    </thead>
                    <tbody>
                      {students.map((st) => (
                        <tr key={st.id} className="border-t border-border">
                          <td className="py-2">{st.last_name}, {st.first_name} <span className="text-xs text-muted-foreground">({st.student_number})</span></td>
                          <td className="py-2">
                            <select value={attStatus[st.id] ?? "present"} onChange={(e) => setAttStatus({ ...attStatus, [st.id]: e.target.value })}
                              className="rounded-sm border border-input bg-background px-2 py-1 text-sm">
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                              <option value="late">Late</option>
                              <option value="excused">Excused</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === "attendance" && !isClassTeacher && (
                <p className="text-sm text-muted-foreground">Only the class teacher can mark attendance for this class.</p>
              )}

              {tab === "marks" && (
                <div>
                  <form onSubmit={createAssessment} className="mb-4 grid gap-2 rounded-sm border border-border bg-parchment p-4 sm:grid-cols-5">
                    <input required placeholder="Name (e.g. Mid-term)" value={newAssess.name} onChange={(e) => setNewAssess({ ...newAssess, name: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm sm:col-span-2" />
                    <select value={newAssess.kind} onChange={(e) => setNewAssess({ ...newAssess, kind: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
                      <option value="test">Test</option><option value="exam">Exam</option><option value="quiz">Quiz</option><option value="assignment">Assignment</option>
                    </select>
                    <input type="number" min={1} value={newAssess.max_score} onChange={(e) => setNewAssess({ ...newAssess, max_score: Number(e.target.value) })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
                    <input type="date" value={newAssess.date} onChange={(e) => setNewAssess({ ...newAssess, date: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
                    <button className="rounded-sm bg-secondary px-3 py-2 text-sm text-secondary-foreground sm:col-span-5">+ Create assessment</button>
                  </form>

                  <div className="mb-4 flex items-center gap-3">
                    <label className="text-xs uppercase tracking-widest text-secondary">Assessment</label>
                    <select value={pickedAssessment ?? ""} onChange={(e) => setPickedAssessment(e.target.value || null)}
                      className="rounded-sm border border-input bg-background px-3 py-1.5 text-sm">
                      <option value="">Select…</option>
                      {assessments.map((a) => <option key={a.id} value={a.id}>{a.name} (/{a.max_score})</option>)}
                    </select>
                    {pickedAssessment && <button onClick={saveMarks} className="ml-auto rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground">Save marks</button>}
                  </div>

                  {pickedAssessment && (
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground">
                        <tr><th className="pb-2">Student</th><th className="pb-2">Score</th></tr>
                      </thead>
                      <tbody>
                        {students.map((st) => (
                          <tr key={st.id} className="border-t border-border">
                            <td className="py-2">{st.last_name}, {st.first_name}</td>
                            <td className="py-2">
                              <input type="number" step="0.01" value={scores[st.id] ?? ""} onChange={(e) => setScores({ ...scores, [st.id]: e.target.value })}
                                className="w-24 rounded-sm border border-input bg-background px-2 py-1 text-sm" />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {msg && <p className="mt-4 text-sm text-secondary">{msg}</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
