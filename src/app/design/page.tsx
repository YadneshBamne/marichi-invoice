import { notFound, redirect } from "next/navigation";

// The design reference moved to /design/kit (every component) and /design/dashboards (the three dashboards). Dev only.
export default function Design() {
  if (process.env.NODE_ENV === "production") notFound();
  redirect("/design/kit");
}
