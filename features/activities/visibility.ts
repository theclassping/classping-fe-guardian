/** Defense in depth for the selected child; the backend also scopes every response. */
export type StudentPhoto = { id?: number | string; image_url?: string; /** "image" or "video"; image_url holds either kind. */ media_type?: "image" | "video" | null; caption?: string | null; position?: number; student_id?: number | string | null; student_ids?: (number | string)[]; tag_state?: "unreviewed" | "individual" | "group" | "legacy" };
export function photoStudentIds(photo: StudentPhoto) {
  return (photo.student_ids ?? (photo.student_id == null ? [] : [photo.student_id])).map(Number).filter(id => Number.isInteger(id) && id > 0);
}
/**
 * A guardian sees the child's own tagged photos plus every shared photo: group shots
 * and untagged photos, whatever their tag_state (backends without tagging send none).
 * Only photos the teacher has not reviewed yet stay hidden.
 */
export function photosForStudent<T extends StudentPhoto>(photos: T[] = [], studentId?: number): T[] {
  if (!studentId) return photos;
  return photos.filter(photo => {
    if (photo.tag_state === "unreviewed") return false;
    const tagged = photoStudentIds(photo);
    return tagged.length === 0 || tagged.includes(studentId);
  });
}
/**
 * The teacher's note for a child is the captions on photos tagged to that child.
 * Shared group/untagged photos are skipped so a note never describes another child.
 */
export function studentCaption(photos: StudentPhoto[] = [], studentId?: number) {
  if (!studentId) return undefined;
  const captions = photos
    .filter(photo => photo.tag_state !== "unreviewed" && photoStudentIds(photo).includes(studentId))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map(photo => photo.caption?.trim())
    .filter((caption): caption is string => Boolean(caption));
  return captions.length ? [...new Set(captions)].join(" ") : undefined;
}

export type MediaKind = "image" | "video";
export type ActivityMedia = { url: string; kind: MediaKind };

const VIDEO_EXTENSION = /\.(mp4|m4v|mov|webm)$/i;

/** Whether an item is a photo or a video: the backend's media_type, else the file extension (older backends send none). */
export function mediaKindOf(photo: Pick<StudentPhoto, "media_type" | "image_url">): MediaKind {
  if (photo.media_type === "image" || photo.media_type === "video") return photo.media_type;
  const path = (photo.image_url ?? "").split(/[?#]/)[0];
  return VIDEO_EXTENSION.test(path) ? "video" : "image";
}

/** The items with a URL, in order, each with its kind. */
export function activityMediaOf(photos: StudentPhoto[] = []): ActivityMedia[] {
  return photos.filter((photo): photo is StudentPhoto & { image_url: string } => Boolean(photo.image_url)).map((photo) => ({ url: photo.image_url, kind: mediaKindOf(photo) }));
}

/** The thumbnail of an activity: its first photo, else its first video. */
export function coverMediaOf(media: readonly ActivityMedia[] = []) {
  return media.find((item) => item.kind === "image") ?? media[0];
}

/** "3 foto · 1 video", leaving out whichever is zero (but always saying something). */
export function mediaCountLabel({ photos, videos }: { photos: number; videos: number }) {
  const parts = [photos || !videos ? `${photos} foto` : "", videos ? `${videos} video` : ""].filter(Boolean);
  return parts.join(" · ");
}
