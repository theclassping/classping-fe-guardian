import { describe, expect, it } from "vitest";
import { activityMediaOf, coverMediaOf, mediaCountLabel, mediaKindOf, photosForStudent } from "@/features/activities/visibility";

describe("activity photos and videos", () => {
  it("trusts the backend's media_type", () => {
    expect(mediaKindOf({ media_type: "video", image_url: "https://r2.test/a.jpg" })).toBe("video");
    expect(mediaKindOf({ media_type: "image", image_url: "https://r2.test/a.mp4" })).toBe("image");
  });

  it("falls back to the file extension, ignoring the presigned query string", () => {
    expect(mediaKindOf({ image_url: "https://r2.test/activity/clip.MOV?X-Amz-Signature=abc" })).toBe("video");
    expect(mediaKindOf({ image_url: "https://r2.test/activity/clip.webm" })).toBe("video");
    expect(mediaKindOf({ image_url: "https://r2.test/activity/photo.jpg?name=x.mp4" })).toBe("image");
    expect(mediaKindOf({ media_type: null })).toBe("image");
  });

  it("keeps the teacher's order, skips items without a URL and follows the child's visibility", () => {
    const items = [
      { image_url: "p1.jpg", media_type: "image" as const, student_id: 1, tag_state: "individual" as const },
      { image_url: "v-other.mp4", media_type: "video" as const, student_id: 2, tag_state: "individual" as const },
      { image_url: "v-group.mp4", media_type: "video" as const, student_id: null, tag_state: "group" as const },
      { media_type: "image" as const, student_id: null },
    ];
    expect(activityMediaOf(photosForStudent(items, 1))).toEqual([{ url: "p1.jpg", kind: "image" }, { url: "v-group.mp4", kind: "video" }]);
  });

  it("uses the first photo as the cover, a video only when there is no photo", () => {
    expect(coverMediaOf([{ url: "v.mp4", kind: "video" }, { url: "p.jpg", kind: "image" }])).toEqual({ url: "p.jpg", kind: "image" });
    expect(coverMediaOf([{ url: "v.mp4", kind: "video" }])).toEqual({ url: "v.mp4", kind: "video" });
    expect(coverMediaOf([])).toBeUndefined();
  });

  it("labels the counts", () => {
    expect(mediaCountLabel({ photos: 3, videos: 1 })).toBe("3 foto · 1 video");
    expect(mediaCountLabel({ photos: 0, videos: 2 })).toBe("2 video");
    expect(mediaCountLabel({ photos: 0, videos: 0 })).toBe("0 foto");
  });
});
