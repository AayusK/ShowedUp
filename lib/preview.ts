// Preview mode: what visitors see on pages that normally need the club passcode or a wallet
// sign-in. Every tab and page opens, filled with the sample data below, so anyone can look
// around. Nothing here is real and nothing is sent anywhere: the server still checks the
// passcode (or the wallet signature) for every real read of names and for every action, so
// pressing a button that changes something asks the visitor to sign in first.
// Shared by the browser only; nothing secret lives here.

import { LEGACY_CLUB_ID, LEGACY_CLUB_NAME, type ClubInfo } from "@/lib/clubs";
import type { Applicant, ClubOpening } from "@/lib/openings";
import type { ChatGroup, ChatMessage } from "@/lib/chat";
import type { Profile, ProfileEvent } from "@/lib/profileClient";
import type { ProfileCard } from "@/lib/profileCard";
import type { Role } from "@/lib/badges";

/** The URL segment of the sample track record: /profile/sample. */
export const SAMPLE_PROFILE_ROUTE = "sample";

/** Made-up wallet addresses. They look like Solana addresses but belong to nobody. */
const fakeWallet = (n: number) => `SampLe${String(n).padStart(2, "0")}WaLLetxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`.slice(0, 44);

const NAMES = ["Alex Rivera", "Jordan Lee", "Sam Patel", "Taylor Kim", "Morgan Chen", "Riley Okafor", "Casey Nguyen", "Jamie Brooks", "Avery Shah", "Quinn Murphy", "Drew Santos", "Rowan Ali"];

const PEOPLE = NAMES.map((name, i) => ({ wallet: fakeWallet(i + 1), name }));

/** Club members, most active first (the dashboard's Overview and Members tabs). */
export const PREVIEW_ROSTER: { wallet: string; name: string; attended: number; roles: Record<string, number> }[] = PEOPLE.map((p, i) => ({
  ...p,
  attended: Math.max(1, 9 - i),
  roles: (i === 0 ? { Mentor: 2, Speaker: 1 } : i === 2 ? { Volunteer: 1 } : i === 4 ? { Speaker: 1 } : {}) as Record<string, number>,
}));

/** Club members by name, to pick from (chat groups, "Add someone"). */
export const PREVIEW_MEMBERS: { wallet: string; name: string }[] = PEOPLE;

/** "Who's here" on a check-in page, newest first. */
export function previewAttendees(count = 9): { wallet: string; name: string; source: "stream" | "app"; addedByOfficer?: boolean; at: string | null }[] {
  const now = Date.now();
  return PEOPLE.slice(0, count).map((p, i) => ({
    ...p,
    source: i % 3 === 2 ? "app" : "stream",
    addedByOfficer: i === 5 ? true : undefined,
    at: new Date(now - i * 90_000).toISOString(),
  }));
}

/** The code shown under a sample QR code. Real codes come from the server once signed in. */
export const PREVIEW_CODE = "SAMPLE";

const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

/** The Openings tab. */
export const PREVIEW_OPENINGS: ClubOpening[] = [
  { id: "sample01", clubId: LEGACY_CLUB_ID, clubName: LEGACY_CLUB_NAME, title: "Hackathon mentor", description: "Help first-time builders get their project working on the day.", role: null, minCount: 3, closesAt: inDays(12), createdAt: inDays(-4), closed: false, applications: 4, pending: 2 },
  { id: "sample02", clubId: LEGACY_CLUB_ID, clubName: LEGACY_CLUB_NAME, title: "Workshop speaker", description: null, role: "Volunteer", minCount: 1, closesAt: null, createdAt: inDays(-9), closed: false, applications: 2, pending: 1 },
  { id: "sample03", clubId: LEGACY_CLUB_ID, clubName: LEGACY_CLUB_NAME, title: "Fall social organizer", description: null, role: null, minCount: 2, closesAt: inDays(-3), createdAt: inDays(-30), closed: true, applications: 3, pending: 0 },
];

/** Who applied to a sample opening. */
export function previewApplicants(openingId: string): { applicants: Applicant[]; total: number } {
  const opening = PREVIEW_OPENINGS.find((o) => o.id === openingId) ?? PREVIEW_OPENINGS[0];
  const statuses = ["pending", "pending", "accepted", "declined"] as const;
  const applicants: Applicant[] = PEOPLE.slice(0, opening.applications).map((p, i) => ({
    wallet: p.wallet,
    name: p.name,
    status: statuses[i % statuses.length],
    appliedAt: inDays(-i - 1),
    summary: {
      counted: opening.minCount + 2 - i,
      qualifies: opening.minCount + 2 - i >= opening.minCount,
      byClub: [{ club: LEGACY_CLUB_NAME, count: Math.max(1, opening.minCount + 1 - i) }, { club: "Hack Club", count: 1 }],
      badges: [],
    },
  }));
  return { applicants, total: applicants.length };
}

/** The Clubs tab (registry admin). */
export const PREVIEW_CLUBS: ClubInfo[] = [
  { id: LEGACY_CLUB_ID, name: LEGACY_CLUB_NAME, issuer: "8BdUdmWv4n1DaQMxfPUbVTTtNDd2NqcJz4r9BWkorexu", verified: true },
  { id: "sampleck", name: "Hack Club", issuer: fakeWallet(40), verified: true },
  { id: "samplewt", name: "Women in Tech", issuer: fakeWallet(41), verified: false },
];

/** Chat groups, their messages and their people. */
export const PREVIEW_CHAT_GROUPS: ChatGroup[] = [
  { id: "sample-everyone", name: "Everyone", purpose: null, isEveryone: true, memberCount: PEOPLE.length },
  { id: "sample-hackathon", name: "Hackathon volunteers", purpose: "Setup and check-in desk on Saturday", isEveryone: false, memberCount: 4 },
  { id: "sample-speakers", name: "Workshop speakers", purpose: "Plan next month’s talks", isEveryone: false, memberCount: 3 },
];

export function previewChat(groupId: string): { messages: ChatMessage[]; people: { wallet: string; name: string }[] } {
  const now = Date.now();
  const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();
  const short = (w: string) => `${w.slice(0, 4)}…${w.slice(-4)}`;
  if (groupId === "sample-hackathon") {
    const people = PEOPLE.slice(0, 4);
    return { people, messages: [
      { id: 1, authorKind: "officer", authorName: "Club officer", authorWallet: null, body: "Thanks for volunteering! Doors open at 9, setup starts at 8:15.", at: at(180) },
      { id: 2, authorKind: "member", authorName: people[1].name, authorWallet: short(people[1].wallet), body: "I can bring the extension cords.", at: at(150) },
      { id: 3, authorKind: "member", authorName: people[2].name, authorWallet: short(people[2].wallet), body: "I’ll take the check-in desk for the first hour.", at: at(148) },
    ] };
  }
  if (groupId === "sample-speakers") {
    const people = PEOPLE.slice(0, 3);
    return { people, messages: [
      { id: 1, authorKind: "officer", authorName: "Club officer", authorWallet: null, body: "Who wants the Nov 30 slot?", at: at(60 * 26) },
      { id: 2, authorKind: "member", authorName: people[0].name, authorWallet: short(people[0].wallet), body: "Me! I can do an intro to wallets.", at: at(60 * 25) },
    ] };
  }
  return { people: PEOPLE, messages: [
    { id: 1, authorKind: "officer", authorName: "Club officer", authorWallet: null, body: "Welcome to the club chat! Builders Meeting is this Thursday at 7.", at: at(60 * 30) },
    { id: 2, authorKind: "member", authorName: PEOPLE[3].name, authorWallet: short(PEOPLE[3].wallet), body: "Will there be pizza?", at: at(60 * 29) },
    { id: 3, authorKind: "officer", authorName: "Club officer", authorWallet: null, body: "Always 🍕", at: at(60 * 29 - 2) },
    { id: 4, authorKind: "member", authorName: PEOPLE[6].name, authorWallet: short(PEOPLE[6].wallet), body: "See everyone there.", at: at(45) },
  ] };
}

/** The sample track record at /profile/sample (and /profile/me before anyone signs in). */
const sampleClub: ClubInfo = PREVIEW_CLUBS[0];
const sampleClub2: ClubInfo = PREVIEW_CLUBS[1];
const day = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 16);
const sampleEvent = (id: string, name: string, d: number, club: ClubInfo, role: Role = "Attendee", location?: string): ProfileEvent => ({
  id, name, date: day(d), location, mint: null, source: "checkin", club, kind: role === "Attendee" ? "attendance" : "contribution", role,
});

export const PREVIEW_PROFILE: Profile = {
  wallet: fakeWallet(1),
  events: [
    sampleEvent("samplee1", "Builders Meeting", -3, sampleClub, "Attendee", "Engineering Hall"),
    sampleEvent("samplee2", "Hack Night", -10, sampleClub, "Mentor"),
    sampleEvent("samplee3", "Intro to Solana", -17, sampleClub, "Attendee", "Library Room 2"),
    sampleEvent("samplee4", "Spring Hackathon", -120, sampleClub2, "Attendee", "Student Union"),
    sampleEvent("samplee5", "Demo Day", -130, sampleClub2, "Speaker"),
  ],
  count: 3,
  contributions: 2,
  tier: "Regular",
  nextTier: { name: "Core Member", min: 5, remaining: 2 },
  unverified: [],
  unverifiedTotal: 0,
};

export const PREVIEW_CARD: ProfileCard = {
  displayName: NAMES[0],
  headline: "Builder and hackathon mentor",
  school: "Sample University",
  major: "Computer Engineering",
  gradYear: 2028,
  bio: "This is a sample track record, so you can see what one looks like. Sign in to see your own.",
  links: [],
  skills: ["TypeScript", "Solana", "Public speaking"],
  isPublic: true,
};
