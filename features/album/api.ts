// The album's source for the selected child, read on the server with the guardian's token.
import { positiveId, recordsOrNull } from "@/lib/records";
import { get } from "@/lib/server-api";
import { UNKNOWN_TEACHER, activityMatchesStudent, teacherForActivity, type TeacherCache } from "@/features/activities/api";
import { mediaKindOf, photosForStudent } from "@/features/activities/visibility";
import type { ApiActivity } from "@/features/activities/types";
import type { ChildProfile, GuardianSchool } from "@/features/family/types";
import { periodRange, type Period } from "@/features/album/core/period";
import type { AlbumActivity, AlbumSource } from "@/features/album/core/types";

/** Published activities of the child within the period (raw). Older backends ignore `date_from`/`date_to`, so the dates are checked here too. */
async function publishedActivitiesBetween(studentId: number, from: string, to: string) {
  const filters = new URLSearchParams({ student_id: String(studentId), is_publish: "true", date_from: from, date_to: to });
  const items = recordsOrNull<ApiActivity>(await get(`/api/activities/?${filters.toString()}`)) || [];
  return items.filter((item) => {
    const day = item.activity_date?.slice(0, 10);
    return item.is_publish !== false && Boolean(day && day >= from && day <= to) && activityMatchesStudent(item, studentId);
  });
}

/** Backend activity → album activity: the child's visible photos, captions and the teacher's remark on the child. */
async function albumActivity(item: ApiActivity, studentId: number, cache: TeacherCache): Promise<AlbumActivity | null> {
  const id = item.id ?? item.name;
  const date = item.activity_date?.slice(0, 10);
  if (id == null || !date) return null;
  const photos = photosForStudent(item.activity_images, studentId)
    // The printed album holds photos only; videos stay on the activity pages.
    .filter((image) => Boolean(image.image_url) && mediaKindOf(image) === "image")
    .map((image, index) => ({ id: String(image.id ?? `${id}-${index}`), url: image.image_url as string, caption: image.caption?.trim() || undefined }));
  // Remarks come in their own list; older backends put them on the student links.
  const remark = ((item.student_remarks ?? []).find((note) => positiveId(note.student_id) === studentId)?.remark
    ?? (item.activity_students ?? []).find((link) => positiveId(link.student_id ?? link.student) === studentId)?.remark)?.trim();
  return {
    id: String(id),
    title: item.name?.trim() || "Aktivitas sekolah",
    date,
    description: item.description?.trim() || undefined,
    teacher: await teacherForActivity(item, cache).then((name) => (name === UNKNOWN_TEACHER ? undefined : name)),
    remark: remark || undefined,
    updatedAt: item.updated_at || undefined,
    photos,
  };
}

export async function albumSourceFor(studentId: number, period: Period, child: ChildProfile, school: GuardianSchool | null): Promise<AlbumSource> {
  const { from, to } = periodRange(period);
  const cache: TeacherCache = new Map();
  const items = await publishedActivitiesBetween(studentId, from, to);
  const activities = (await Promise.all(items.map((item) => albumActivity(item, studentId, cache)))).filter((item): item is AlbumActivity => item !== null);
  return {
    subject: { kind: "child", id: studentId, name: child.name, nickname: child.nickname || child.firstName, initials: child.initials, className: child.className },
    period,
    school: { name: school?.name || "Sekolah", branchName: school?.branch_name },
    activities,
    generatedAt: new Date().toISOString(),
  };
}
