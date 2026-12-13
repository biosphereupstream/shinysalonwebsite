"use server";

import { auth } from "@/lib/auth/server";
import { revalidatePath } from "next/cache";

export async function signOut() {
  try {
    await (auth as any).signOut?.();
  } catch {
    // Client-side authClient.signOut() also clears cookies cleanly
  }
  revalidatePath("/");
  return { success: true };
}
