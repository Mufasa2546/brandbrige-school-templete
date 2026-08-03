import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/student-life")({
  component: StudentLifePage,
  head: () => ({
    meta: [
      { title: "Student Life" },
      { name: "description", content: "Sport, music, drama, debate, service — life at our school beyond the classroom." },
      { property: "og:title", content: "Student Life" },
      { property: "og:description", content: "Sport, music, drama, debate, service — life beyond the classroom." },
      { property: "og:type", content: "website" },
    ],
  }),
});

const AREAS = [
  { title: "Sports", desc: "Twelve codes from rugby and cricket to swimming, tennis and athletics.", tag: "Athletics" },
  { title: "Music", desc: "Choirs, orchestras, ensembles and individual tuition across instruments.", tag: "Arts" },
  { title: "Drama", desc: "Full-scale annual productions, workshop theatre and public speaking.", tag: "Arts" },
  { title: "Debate & MUN", desc: "Weekly debate, Model UN, and inter-school public speaking circuits.", tag: "Leadership" },
  { title: "Robotics & STEM", desc: "Robotics team, coding club, science olympiad, maths olympiad.", tag: "Innovation" },
  { title: "Science Club", desc: "Field ecology, astronomy nights, and student-led research projects.", tag: "Innovation" },
  { title: "Art & Design", desc: "Studios for painting, sculpture, ceramics, photography and digital design.", tag: "Arts" },
  { title: "Culture", desc: "Traditional dance, cultural festivals, and heritage celebrations.", tag: "Community" },
  { title: "Community Service", desc: "Ongoing partnerships with local schools, clinics and NGOs.", tag: "Service" },
  { title: "Agriculture", desc: "Working school farm, permaculture garden, and livestock husbandry.", tag: "Sustainability" },
  { title: "Leadership", desc: "Prefect body, house captains, and the student-led council.", tag: "Leadership" },
  { title: "Trips & Expeditions", desc: "Adventure weeks, cultural exchanges, and university tours.", tag: "Adventure" },
];

function StudentLifePage() {
  const s = useSchool();
  return (
    <SiteShell>
      <PageHero eyebrow="Beyond the classroom" title="Student Life" description={`Life at ${s.short_name ?? s.name} is measured in more than lessons. Discover the pursuits that shape our students.`} />
      <section className="container-page py-16 md:py-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {AREAS.map((a, i) => (
            <article
              key={a.title}
              className="hover-lift crest-frame flex h-full flex-col rounded-sm bg-card p-7 animate-fade-up"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <p className="text-[10px] uppercase tracking-[0.3em] text-accent">{a.tag}</p>
              <p className="mt-3 font-serif text-2xl text-primary">{a.title}</p>
              <span className="my-3 block gold-rule" />
              <p className="text-sm leading-relaxed text-foreground/75">{a.desc}</p>
            </article>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
