import { z } from "zod";

export const createTodoSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  deadline: z.string().optional(), // ISO date string
  tags: z.array(z.string()).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  visibility: z.enum(["private", "public", "shared"]).optional(),
  sharedWith: z.array(z.string()).optional(),
});

export const updateTodoSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
  description: z.string().optional(),
  deadline: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  visibility: z.enum(["private", "public", "shared"]).optional(),
  sharedWith: z.array(z.string()).optional(),
  completed: z.boolean().optional(),
});
