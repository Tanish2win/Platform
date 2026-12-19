import { z } from "zod";
export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  website: z.string().max(0).optional(), // honeypot: real people leave this empty
});
