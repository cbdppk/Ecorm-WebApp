import { z } from "zod";

const roleSchema = z.enum(["USER", "ADMIN", "OPS", "SUPPORT"]);

export const roleChangeSchema = z.object({
  userId: z.string().cuid(),
  roles: z.array(roleSchema).min(1).max(4)
}).refine((value) => new Set(value.roles).size === value.roles.length, {
  message: "Roles must be unique",
  path: ["roles"]
});

export type RoleChangeInput = z.infer<typeof roleChangeSchema>;
