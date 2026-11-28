import { redirect } from "next/navigation";

// The site opens straight into the CRM; the public introduction lives on the website-melo site.
export default function Home() {
  redirect("/dashboard/turnover-dashboard.html");
}
