import { Bell, Mail, MessageCircle, type LucideIcon } from "lucide-react";
import type { Channel } from "./types";

export const CHANNELS: Channel[] = ["whatsapp", "email", "webpush"];

export const CHANNEL_META: Record<Channel, { label: string; icon: LucideIcon; accent: string }> = {
  whatsapp: { label: "WhatsApp", icon: MessageCircle, accent: "text-emerald-600" },
  email: { label: "Email", icon: Mail, accent: "text-sky-600" },
  webpush: { label: "Web Push", icon: Bell, accent: "text-violet-600" },
};
