import { Hono } from "hono";
import { db } from "../db";
import { z } from "zod";
import type { MemoSnapshotResponse, CommentResponse } from "../types";

export const publicRouter = new Hono();

// GET /api/public/memo/:memoId — minimal read-only snapshot for comment page (no auth)
publicRouter.get("/memo/:memoId", async (c) => {
  const memoId = c.req.param("memoId");
  const memo = await db.memo.findUnique({
    where: { id: memoId },
    select: { id: true, date: true, dayType: true, courseStatus: true, overallUpdate: true },
  });
  if (!memo) return c.json({ error: { message: "Not found" } }, 404);
  return c.json({ data: memo as MemoSnapshotResponse });
});

const SubmitCommentSchema = z.object({
  author: z.string().max(50).default(""),
  area: z.string().max(100).default(""),
  body: z.string().min(1).max(2000),
});

// POST /api/public/comment/:memoId — submit a comment, no login required
publicRouter.post("/comment/:memoId", async (c) => {
  const memoId = c.req.param("memoId");
  const memo = await db.memo.findUnique({ where: { id: memoId } });
  if (!memo) return c.json({ error: { message: "Memo not found" } }, 404);
  const body = await c.req.json();
  const parsed = SubmitCommentSchema.parse(body);
  const comment = await db.comment.create({
    data: { memoId, ...parsed },
  });
  const response: CommentResponse = {
    ...comment,
    createdAt: comment.createdAt.toISOString(),
  };
  return c.json({ data: response }, 201);
});
