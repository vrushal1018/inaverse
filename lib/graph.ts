/**
 * Microsoft Graph, called on the server as the signed-in employee (delegated permissions).
 * Each function falls back to sample data when there is no token or the call fails,
 * and says which it returned in `source`, so tiles can label sample data.
 */
import { MOCK } from "./config";
import { getGraphToken } from "./session";
import { listAnnouncements, type AnnouncementItem } from "./store";
import { getPrisma } from "./prisma";
import * as sample from "@/data/sample";

export type Source = "graph" | "sample";
export type Mail = { id: string; from: string; initials: string; subject: string; preview: string; time: string; unread: boolean };
export type Meeting = {
  id: string;
  time: string;
  subject: string;
  detail: string;
  joinUrl?: string;
  webLink?: string;
  dayLabel?: string;
  startIso?: string;
  isAllDay?: boolean;
};
export type CalendarInfo = { id: string; name: string; owner?: string; isDefault?: boolean };
export type Team = { id: string; name: string; description: string; initials: string };
export type DirectoryPerson = {
  id: string;
  name: string;
  email: string;
  initials: string;
  jobTitle: string;
  department: string;
  office: string;
};

export type PersonProfile = DirectoryPerson & {
  phone?: string;
  city?: string;
  manager?: { id: string; name: string; jobTitle?: string };
};

const initialsOf = (s: string) => s.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });

async function graph<T>(path: string): Promise<T | null> {
  const res = await graphWithStatus<T>(path);
  return res.data;
}

async function graphWithStatus<T>(path: string): Promise<{ data: T | null; status: number }> {
  if (MOCK) return { data: null, status: 0 };
  const token = await getGraphToken();
  if (!token) return { data: null, status: 401 };
  const res = await fetch(`https://graph.microsoft.com/v1.0${path}`, {
    headers: { Authorization: `Bearer ${token}`, Prefer: 'outlook.timezone="India Standard Time"' },
    cache: "no-store"
  });
  if (!res.ok) {
    console.error(`[graph] ${res.status} on ${path.split("?")[0]}`);
    return { data: null, status: res.status };
  }
  return { data: (await res.json()) as T, status: res.status };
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

type GraphEvent = {
  id: string;
  subject: string;
  isAllDay?: boolean;
  start: { dateTime: string };
  end: { dateTime: string };
  isOnlineMeeting: boolean;
  onlineMeeting?: { joinUrl?: string } | null;
  webLink?: string;
  location?: { displayName: string };
};

function toTeamsDirectUrl(joinUrl?: string | null): string | undefined {
  if (!joinUrl) return undefined;
  return /^https?:\/\/teams\.(microsoft|live)\.com\//i.test(joinUrl)
    ? joinUrl.replace(/^https?:\/\//i, "msteams://")
    : joinUrl;
}

function mapEvent(e: GraphEvent): Meeting {
  const mins = Math.round((Date.parse(e.end.dateTime) - Date.parse(e.start.dateTime)) / 60000);
  const place = e.isOnlineMeeting ? "Teams" : e.location?.displayName || "In person";
  const dayLabel = new Date(e.start.dateTime.slice(0, 10) + "T12:00:00+05:30").toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata"
  });
  const startIso = e.isAllDay
    ? undefined
    : e.start.dateTime.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(e.start.dateTime)
      ? e.start.dateTime
      : `${e.start.dateTime.slice(0, 19)}+05:30`;
  return {
    id: e.id,
    time: e.isAllDay ? "All day" : e.start.dateTime.slice(11, 16),
    subject: e.subject || "(No title)",
    detail: e.isAllDay ? place : `${place} · ${mins} min`,
    joinUrl: toTeamsDirectUrl(e.onlineMeeting?.joinUrl),
    webLink: e.webLink,
    dayLabel,
    startIso,
    isAllDay: e.isAllDay
  };
}

export async function getToday(): Promise<{ source: Source; items: Meeting[] }> {
  const istDate = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const start = new Date(`${istDate}T00:00:00+05:30`);
  const end = new Date(`${istDate}T23:59:59.999+05:30`);
  const r = await graph<{ value: GraphEvent[] }>(
    `/me/calendarView?startDateTime=${start.toISOString()}&endDateTime=${end.toISOString()}&$top=8&$orderby=start/dateTime&$select=id,subject,isAllDay,start,end,isOnlineMeeting,onlineMeeting,webLink,location`
  );
  if (!r) return { source: "sample", items: sample.meetings };
  return { source: "graph", items: r.value.map(mapEvent) };
}

export async function getUpcomingCalendar(days = 7): Promise<{
  source: Source;
  calendars: CalendarInfo[];
  events: Meeting[];
}> {
  const istDate = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const start = new Date(`${istDate}T00:00:00+05:30`);
  const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);

  const [cals, evs] = await Promise.all([
    graph<{ value: { id: string; name: string; isDefaultCalendar?: boolean; owner?: { name?: string } }[] }>(
      "/me/calendars?$select=id,name,isDefaultCalendar,owner"
    ),
    graph<{ value: GraphEvent[] }>(
      `/me/calendarView?startDateTime=${start.toISOString()}&endDateTime=${end.toISOString()}&$top=25&$orderby=start/dateTime&$select=id,subject,isAllDay,start,end,isOnlineMeeting,onlineMeeting,webLink,location`
    )
  ]);

  if (!evs) {
    return {
      source: "sample",
      calendars: [{ id: "cal-1", name: "Calendar (Sample)", isDefault: true }],
      events: sample.meetings
    };
  }

  return {
    source: "graph",
    calendars: (cals?.value ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      owner: c.owner?.name,
      isDefault: c.isDefaultCalendar
    })),
    events: evs.value.map(mapEvent)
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

/**
 * Search employees from Microsoft Entra ID (/users, requires User.ReadBasic.All).
 * Falls back to Supabase Employee table + sample directory when unconsented or in MOCK_MODE.
 */
export async function searchPeople(query = ""): Promise<{ source: Source; items: DirectoryPerson[]; fallbackReason?: string; activeOnly?: boolean }> {
  const needle = query.trim().toLowerCase();
  type U = {
    id: string;
    displayName: string;
    mail: string | null;
    userPrincipalName: string;
    jobTitle: string | null;
    department: string | null;
    officeLocation: string | null;
    userType?: string | null;
  };
  // Try filtering strictly to enabled accounts (requires User.Read.All).
  // Fall back to User.ReadBasic.All query if accountEnabled isn't permitted yet.
  let activeOnly = true;
  let r = await graphWithStatus<{ value: U[] }>(
    "/users?$top=999&$filter=accountEnabled eq true&$select=id,displayName,mail,userPrincipalName,jobTitle,department,officeLocation,userType"
  );
  if (!r.data?.value) {
    activeOnly = false;
    r = await graphWithStatus<{ value: U[] }>(
      "/users?$top=999&$select=id,displayName,mail,userPrincipalName,jobTitle,department,officeLocation"
    );
  }
  if (r.data?.value) {
    const mapped: DirectoryPerson[] = r.data.value
      .filter(
        (u) =>
          u.displayName &&
          (u.mail || u.userPrincipalName) &&
          u.userType !== "Guest" &&
          !u.userPrincipalName.includes("#EXT#")
      )
      .map((u) => {
        const email = (u.mail || u.userPrincipalName).toLowerCase();
        return {
          id: u.id,
          name: u.displayName,
          email,
          initials: initialsOf(u.displayName),
          jobTitle: u.jobTitle || "Staff",
          department: u.department || "Ina TechFM",
          office: u.officeLocation || ""
        };
      })
      .filter((p) => !needle || `${p.name} ${p.email} ${p.jobTitle} ${p.department} ${p.office}`.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { source: "graph", items: mapped, activeOnly };
  }

  const fallbackReason = MOCK ? "MOCK_MODE enabled" : `M365 /users HTTP ${r.status}`;
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.employee.findMany({ orderBy: { name: "asc" }, take: 200 });
    const mapped: DirectoryPerson[] = rows
      .map((e) => ({
        id: e.id,
        name: e.name,
        email: e.email,
        initials: initialsOf(e.name),
        jobTitle: "Portal member",
        department: e.department || "Ina TechFM",
        office: e.city || ""
      }))
      .filter((p) => !needle || `${p.name} ${p.email} ${p.department} ${p.office}`.toLowerCase().includes(needle));
    return { source: "sample", items: mapped, fallbackReason };
  }

  const fallback: DirectoryPerson[] = sample.people
    .filter((p) => p.initials !== "EV")
    .map((p, i) => ({
      id: `sp-${i}`,
      name: p.name,
      email: `${p.name.toLowerCase().replace(/\s+/g, ".")}@inatechfm.local`,
      initials: p.initials,
      jobTitle: p.detail,
      department: "Ina TechFM",
      office: ""
    }))
    .filter((p) => !needle || `${p.name} ${p.email} ${p.jobTitle}`.toLowerCase().includes(needle));
  return { source: "sample", items: fallback, fallbackReason };
}

export async function getPersonProfile(id: string): Promise<{ source: Source; person: PersonProfile | null }> {
  type U = {
    id: string;
    displayName: string;
    mail: string | null;
    userPrincipalName: string;
    jobTitle: string | null;
    department: string | null;
    officeLocation: string | null;
    mobilePhone?: string | null;
    businessPhones?: string[];
    city?: string | null;
  };
  const [u, mgr] = await Promise.all([
    graph<U>(
      `/users/${encodeURIComponent(id)}?$select=id,displayName,mail,userPrincipalName,jobTitle,department,officeLocation,mobilePhone,businessPhones,city`
    ),
    graph<{ id: string; displayName: string; jobTitle?: string | null }>(
      `/users/${encodeURIComponent(id)}/manager?$select=id,displayName,jobTitle`
    )
  ]);

  if (u?.displayName) {
    const email = (u.mail || u.userPrincipalName).toLowerCase();
    return {
      source: "graph",
      person: {
        id: u.id,
        name: u.displayName,
        email,
        initials: initialsOf(u.displayName),
        jobTitle: u.jobTitle || "Staff",
        department: u.department || "Ina TechFM",
        office: u.officeLocation || u.city || "",
        phone: u.mobilePhone || u.businessPhones?.[0] || undefined,
        city: u.city || undefined,
        manager: mgr?.displayName ? { id: mgr.id, name: mgr.displayName, jobTitle: mgr.jobTitle ?? undefined } : undefined
      }
    };
  }

  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.employee.findFirst({
      where: { OR: [{ id }, { email: id }, { entraOid: id }] },
      include: { manager: true }
    });
    if (row) {
      return {
        source: "sample",
        person: {
          id: row.id,
          name: row.name,
          email: row.email,
          initials: initialsOf(row.name),
          jobTitle: "Portal member",
          department: row.department || "Ina TechFM",
          office: row.city || "",
          city: row.city || undefined,
          manager: row.manager ? { id: row.manager.id, name: row.manager.name } : undefined
        }
      };
    }
  }

  return { source: "sample", person: null };
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

/**
 * Fetch announcements from a Microsoft Teams channel (requires ChannelMessage.Read.All).
 * Uses TEAMS_ANNOUNCEMENTS_TEAM_ID / TEAMS_ANNOUNCEMENTS_CHANNEL_ID if set,
 * otherwise auto-discovers an "Announcements" (or "General") channel from joinedTeams.
 * Falls back to local/sample announcements when not configured or unconsented.
 */
export async function getTeamsAnnouncements(): Promise<{
  source: Source;
  items: AnnouncementItem[];
  channelLabel?: string;
  fallbackReason?: string;
}> {
  const local = await listAnnouncements();
  if (MOCK) return { source: "sample", items: local, fallbackReason: "MOCK_MODE is enabled" };

  let teamId = process.env.TEAMS_ANNOUNCEMENTS_TEAM_ID?.trim();
  let channelId = process.env.TEAMS_ANNOUNCEMENTS_CHANNEL_ID?.trim();
  let channelLabel: string | undefined;

  if (!teamId || !channelId) {
    const joined = await graphWithStatus<{ value: { id: string; displayName: string }[] }>("/me/joinedTeams?$select=id,displayName");
    if (!joined.data) return { source: "sample", items: local, fallbackReason: `joinedTeams HTTP ${joined.status}` };
    if (joined.data.value.length === 0) return { source: "sample", items: local, fallbackReason: "User has 0 joined Teams" };

    const sortedTeams = [...joined.data.value].sort((a, b) => {
      const aPref = /all\s*staff|announcement|itf/i.test(a.displayName) ? 0 : 1;
      const bPref = /all\s*staff|announcement|itf/i.test(b.displayName) ? 0 : 1;
      return aPref - bPref;
    });

    let lastReason = "No readable channels";
    let emptyMatch: { channelLabel: string } | undefined;
    for (const team of sortedTeams.slice(0, 8)) {
      const channels = await graphWithStatus<{ value: { id: string; displayName: string }[] }>(`/teams/${team.id}/channels?$select=id,displayName`);
      if (!channels.data) {
        lastReason = `channels HTTP ${channels.status} (${team.displayName})`;
        continue;
      }
      if (channels.data.value.length === 0) {
        lastReason = `0 channels in ${team.displayName}`;
        continue;
      }
      const sortedChannels = [...channels.data.value].sort((a, b) => {
        const rank = (name: string) => (/announcement/i.test(name) ? 0 : /^general$/i.test(name) ? 1 : 2);
        return rank(a.displayName) - rank(b.displayName);
      });
      for (const ch of sortedChannels.slice(0, 4)) {
        const msgs = await fetchChannelMessages(team.id, ch.id);
        if (!msgs.data) {
          lastReason = `messages HTTP ${msgs.status} (${team.displayName} · ${ch.displayName})`;
          continue;
        }
        const label = `${team.displayName} · ${ch.displayName}`;
        if (msgs.data.length > 0) {
          return { source: "graph", items: msgs.data, channelLabel: label };
        }
        if (!emptyMatch) emptyMatch = { channelLabel: label };
      }
    }
    if (emptyMatch) {
      return { source: "graph", items: local, channelLabel: emptyMatch.channelLabel };
    }
    return { source: "sample", items: local, fallbackReason: lastReason };
  }

  const msgs = await fetchChannelMessages(teamId, channelId);
  if (!msgs.data) return { source: "sample", items: local, fallbackReason: `messages HTTP ${msgs.status}` };
  return { source: "graph", items: msgs.data.length > 0 ? msgs.data : local, channelLabel };
}

async function fetchChannelMessages(
  teamId: string,
  channelId: string
): Promise<{ data: AnnouncementItem[] | null; status: number }> {
  type Msg = {
    id: string;
    subject: string | null;
    importance: string;
    createdDateTime: string;
    messageType: string;
    body?: { content?: string };
    from?: { user?: { displayName?: string } };
  };
  const res = await graphWithStatus<{ value: Msg[] }>(`/teams/${teamId}/channels/${channelId}/messages?$top=10`);
  if (!res.data) return { data: null, status: res.status };

  const mapped: AnnouncementItem[] = res.data.value
    .filter((m) => m.messageType === "message" && (m.subject || stripHtml(m.body?.content ?? "")))
    .map((m) => {
      const text = stripHtml(m.body?.content ?? "");
      const title = m.subject?.trim() || text.slice(0, 72) + (text.length > 72 ? "…" : "");
      const body = m.subject?.trim() ? text : text.length > 72 ? text.slice(72).trim() : "";
      const tag: AnnouncementItem["tag"] =
        m.importance === "urgent" || m.importance === "high" ? "ACTION" : m.subject ? "NEW" : "INFO";
      const tone = tag.toLowerCase() as AnnouncementItem["tone"];
      const author = m.from?.user?.displayName ?? "Teams";
      const dateStr = new Date(m.createdDateTime).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata"
      });
      return {
        id: m.id,
        tag,
        tone,
        title,
        body: body.slice(0, 220),
        meta: `${author} · ${dateStr}`,
        publishAt: m.createdDateTime
      };
    });

  return { data: mapped, status: res.status };
}
