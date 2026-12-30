import { z } from "zod";

export const todoTitleSchema = z.string().trim().min(1, "Enter a to-do.").max(200);
export const todoPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
export const todoStatusSchema = z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]);
export const todoCategorySchema = z.enum(["PERSONAL", "WORK", "LEARNING", "HEALTH", "OTHER"]);

export const todoInputSchema = z.object({
  title: todoTitleSchema,
  description: z.string().trim().max(2000),
  priority: todoPrioritySchema,
  status: todoStatusSchema,
  category: todoCategorySchema,
  dueDate: z.iso.date().nullable(),
  dueTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).nullable(),
}).refine((value) => !value.dueTime || value.dueDate, {
  message: "Choose a due date before adding a due time.",
  path: ["dueTime"],
});

export type TodoInput = z.infer<typeof todoInputSchema>;

export const defaultTodoInput: TodoInput = {
  title: "",
  description: "",
  priority: "MEDIUM",
  status: "PENDING",
  category: "PERSONAL",
  dueDate: null,
  dueTime: null,
};
