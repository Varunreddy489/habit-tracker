import "server-only";
import { prisma } from "@/lib/prisma";

export function getTodoDelegate() {
  if (!prisma.todo?.fields?.status) {
    throw new Error(
      "Prisma Client is out of date. Restart the Next.js server to load the to-do model.",
    );
  }
  return prisma.todo;
}
