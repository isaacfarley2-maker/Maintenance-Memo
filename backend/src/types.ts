import { z } from "zod";

const AreaWorkSchema = z.object({
  status: z.enum(["Complete", "Partial", "Skipped", "N/A"]).default("N/A"),
  mainWork: z.string().default(""),
  otherWork: z.array(z.string()).default([]),
  skipReason: z.string().default(""),
});

export const CreateMemoSchema = z.object({
  date: z.string(),
  dayType: z.enum(["Mow day", "Spray day", "Cultural", "Event prep", "Holiday/no maint", "Other"]),
  crewCount: z.number().int().min(0).default(0),
  courseStatus: z.enum(["All systems normal", "Minor issue", "Major issue", "Closed"]),
  overallUpdate: z.string().default(""),
  quickFlags: z.array(z.string()).default([]),
  paulFollowUp: z.string().default(""),
  tomorrowCarryover: z.string().default(""),
  dailySetup: AreaWorkSchema.default({}),
  greens: AreaWorkSchema.default({}),
  teesApproaches: AreaWorkSchema.default({}),
  fairwaysRough: AreaWorkSchema.default({}),
  bunkers: AreaWorkSchema.default({}),
  irrigation: AreaWorkSchema.default({}),
  shopEquipment: AreaWorkSchema.default({}),
  projectsAdmin: AreaWorkSchema.default({}),
  paulNote: z.string().default(""),
});

export const UpdateMemoSchema = CreateMemoSchema.partial();

export type AreaWork = z.infer<typeof AreaWorkSchema>;
export type CreateMemo = z.infer<typeof CreateMemoSchema>;
export type UpdateMemo = z.infer<typeof UpdateMemoSchema>;

export interface CommentResponse {
  id: string;
  memoId: string;
  author: string;
  area: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface InboxMemoResponse {
  id: string;
  date: string;
  dayType: string;
  courseStatus: string;
  overallUpdate: string;
  unreadCount: number;
}

export interface MemoSnapshotResponse {
  id: string;
  date: string;
  dayType: string;
  courseStatus: string;
  overallUpdate: string;
}

export interface MemoResponse {
  id: string;
  date: string;
  dayType: string;
  crewCount: number;
  courseStatus: string;
  overallUpdate: string;
  quickFlags: string[];
  paulFollowUp: string;
  tomorrowCarryover: string;
  dailySetup: AreaWork;
  greens: AreaWork;
  teesApproaches: AreaWork;
  fairwaysRough: AreaWork;
  bunkers: AreaWork;
  irrigation: AreaWork;
  shopEquipment: AreaWork;
  projectsAdmin: AreaWork;
  paulNote: string;
  pdfGeneratedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
