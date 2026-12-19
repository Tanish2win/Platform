import { z } from "zod";
import { blankToNull } from "@/lib/utils/admin-forms";

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z.preprocess(blankToNull, z.string().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number").nullable()),
});
export const emailSchema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254) });
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(72),
  newPassword: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer")
    .regex(/[A-Za-z]/, "Include at least one letter").regex(/[0-9]/, "Include at least one number"),
});
/** Avatars live at "<user id>/<file>" in the public avatars bucket. */
export const avatarPath = (uid: string) => new RegExp(`^${uid}/avatar-\\d{10,14}\\.(jpg|jpeg|png|webp)$`);
