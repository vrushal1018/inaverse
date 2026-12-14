/**
 * Microsoft Graph, called on the server as the signed-in employee (delegated permissions).
 * Each function falls back to sample data when there is no token or the call fails,
 * and says which it returned in `source`, so tiles can label sample data.
 */
import { MOCK } from "./config";
import { getGraphToken } from "./session";
import * as sample from "@/data/sample";

export type Source = "graph" | "sample";
export type Mail = { id: string; from: string; initials: string; subject: string; preview: string; time: string; unread: boolean };
export type Meeting = { id: string; time: string; subject: string; detail: string };
export type Team = { id: string; name: string; description: string; initials: string };

const initialsOf = (s: string) => s.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });

async function graph<T>(path: string): Promise<T | null> {
  if (MOCK) return null;
  const token = await getGraphToken();
  if (!token) return null;
  const res = await fetch(`https://graph.microsoft.com/v1.0${path}`, {
    headers: { Authorization: `Bearer ${token}`, Prefer: 'outlook.timezone="India Standard Time"' },
    cache: "no-store"
  });
  if (!res.ok) return null;
  return res.json() as Promise<T>;
}

export async function getInbox(): Promise<{ source: Source; unread: number; items: Mail[] }> {
  type R = { value: { id: string; subject: string; bodyPreview: string; receivedDateTime: string; isRead: boolean; from?: { emailAddress: { name: string } } }[] };
  const r = await graph<R>("/me/mailFolders/inbox/messages?$top=4&$select=id,subject,bodyPreview,receivedDateTime,isRead,from&$orderby=receivedDateTime desc");
  const c = await graph<{ unreadItemCount: number }>("/me/mailFolders/inbox?$select=unreadItemCount");
  if (!r) return { source: "sample", unread: 12, items: sample.mails };
  return {
    source: "graph",
    unread: c?.unreadItemCount ?? 0,
    items: r.value.map((m) => {
      const from = m.from?.emailAddress.name ?? "Unknown";
      return { id: m.id, from, initials: initialsOf(from), subject: m.subject, preview: m.bodyPreview, time: hhmm(m.receivedDateTime), unread: !m.isRead };
    })
  };
}

export async function getToday(): Promise<{ source: Source; items: Meeting[] }> {
  const istDate = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const start = new Date(`${istDate}T00:00:00+05:30`);
  const end = new Date(`${istDate}T23:59:59.999+05:30`);
  type R = { value: { id: string; subject: string; start: { dateTime: string }; end: { dateTime: string }; isOnlineMeeting: boolean; location?: { displayName: string } }[] };
  const r = await graph<R>(`/me/calendarView?startDateTime=${start.toISOString()}&endDateTime=${end.toISOString()}&$top=5&$orderby=start/dateTime&$select=id,subject,start,end,isOnlineMeeting,location`);
  if (!r) return { source: "sample", items: sample.meetings };
  return {
    source: "graph",
    items: r.value.map((e) => {
      const mins = Math.round((Date.parse(e.end.dateTime) - Date.parse(e.start.dateTime)) / 60000);
      return { id: e.id, time: e.start.dateTime.slice(11, 16), subject: e.subject, detail: `${e.isOnlineMeeting ? "Teams" : e.location?.displayName || "In person"} · ${mins} min` };
    })
  };
}

export async function getTeams(): Promise<{ source: Source; items: Team[] }> {
  const r = await graph<{ value: { id: string; displayName: string; description: string | null }[] }>("/me/joinedTeams?$select=id,displayName,description");
  if (!r) return { source: "sample", items: sample.teams };
  return { source: "graph", items: r.value.slice(0, 6).map((t) => ({ id: t.id, name: t.displayName, description: t.description ?? "", initials: initialsOf(t.displayName) })) };
}

export async function getMe(fallbackName: string) {
  const r = await graph<{ displayName: string; jobTitle: string | null; officeLocation: string | null }>("/me?$select=displayName,jobTitle,officeLocation");
  return {
    name: r?.displayName ?? fallbackName,
    jobTitle: r?.jobTitle ?? "VP, Design & Projects",
    office: r?.officeLocation ?? "Thane office"
  };
}
