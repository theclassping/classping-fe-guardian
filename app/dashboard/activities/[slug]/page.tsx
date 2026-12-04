import Link from "next/link";
import { ArrowLeft, CalendarDays, LockKeyhole, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { activityForBackend } from "@/features/activities/api";
import { selectedStudentForRequest } from "@/features/family/api";
import ActivityMediaSlider from "@/features/activities/components/ActivityMediaSlider";

export default async function ActivityDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { child, numericStudentId } = await selectedStudentForRequest();
  const activity = await activityForBackend(slug, numericStudentId);
  if (!activity) notFound();

  return (
    <article className="detail-page">
      <Link className="back-link" href="/dashboard/activities"><ArrowLeft /> Kembali ke aktivitas</Link>
      <section className="detail-hero panel">
        <div className={`detail-art ${activity.tone}`}><ActivityMediaSlider media={activity.media} emoji={activity.emoji} title={activity.title} /></div>
        <div className="detail-hero-copy">
          <span className="activity-date"><CalendarDays /> {activity.date} · {activity.time}</span>
          <h1>{activity.title}</h1>
          <p>{activity.description}</p>
          <div className="tag-list">{activity.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
        </div>
      </section>
      <section className="detail-grid">
        <div className="note-card panel"><span className="note-avatar">{activity.teacher.slice(3, 5)}</span><div><small>CATATAN {activity.teacher.toUpperCase()}</small><h2>Perkembangan yang terlihat</h2><p>{activity.teacherNote}</p></div><Sparkles /></div>
        <div className="privacy-card panel"><LockKeyhole /><div><h2>Privasi anak terjaga</h2><p>Foto, video individual, dan catatan {child.nickname || child.firstName} hanya dapat dilihat oleh wali yang terhubung. Foto dan video bersama dibagikan kepada wali peserta kegiatan.</p></div></div>
      </section>
    </article>
  );
}
