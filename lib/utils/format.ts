export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR",
    maximumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
  }).format(rupees);
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return "";
  const h = Math.floor(minutes / 60), m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

export function formatLessonDuration(seconds: number): string {
  if (seconds <= 0) return "";
  const m = Math.round(seconds / 60);
  return `${m} min`;
}

export function formatBytes(bytes: number | null): string {
  if (!bytes) return "";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0, n = bytes;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n < 10 && i > 0 ? n.toFixed(1) : Math.round(n)} ${units[i]}`;
}

export const levelLabel: Record<string, string> = {
  beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", all_levels: "All levels",
};
export const kindLabel: Record<string, string> = {
  pdf: "PDF", doc: "Document", ppt: "Presentation", excel: "Spreadsheet",
  zip: "Archive", image: "Image", link: "Link", video_ref: "Video",
};
