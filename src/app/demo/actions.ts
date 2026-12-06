"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { DEMO_ROLES, demoEnabled, type DemoRole } from "@/server/demo";

export async function demoLogin(fd: FormData) {
  const role = String(fd.get("role")) as DemoRole;
  if (!demoEnabled() || !DEMO_ROLES.includes(role)) redirect("/login");
  await auth.api.demoLogin({ body: { role }, headers: await headers() });
  redirect("/dashboard");
}
