import type { Metadata } from "next";
import { NotificationSettings } from "@/components/admin/NotificationSettings";

export const metadata: Metadata = { title: "Notification Settings" };

export default function NotificationSettingsPage() {
  return <NotificationSettings />;
}
