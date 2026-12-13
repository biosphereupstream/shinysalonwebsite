import { getContentBySection } from "@/app/actions/content";
import AppointmentClient from "./AppointmentClient";

export default async function AppointmentPage() {
  const rawContent = await getContentBySection("Appointment");
  const content = rawContent.reduce((acc, curr) => ({ ...acc, [curr.id]: curr.value }), {} as Record<string, string>);

  return <AppointmentClient content={content} />;
}
