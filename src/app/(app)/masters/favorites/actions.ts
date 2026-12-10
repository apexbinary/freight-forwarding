"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

function optionalString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

export async function createBookmark(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const name = String(formData.get("name") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  if (!name || !url) return;

  await prisma.bookmark.create({
    data: {
      companyId: session.companyId,
      userId: session.userId,
      name,
      url,
      tags: optionalString(formData, "tags"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  revalidatePath("/masters/favorites");
}

export async function deleteBookmark(id: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  await prisma.bookmark.deleteMany({ where: { id, userId: session.userId } });

  revalidatePath("/masters/favorites");
}
