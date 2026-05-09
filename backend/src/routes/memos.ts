import { Hono } from "hono";
import { db } from "../db";
import { CreateMemoSchema, UpdateMemoSchema, MemoResponse, InboxMemoResponse, CommentResponse } from "../types";

export const memosRouter = new Hono();

function parseMemo(memo: any): MemoResponse {
  return {
    ...memo,
    quickFlags: JSON.parse(memo.quickFlags || "[]"),
    dailySetup: JSON.parse(memo.dailySetup || "{}"),
    greens: JSON.parse(memo.greens || "{}"),
    teesApproaches: JSON.parse(memo.teesApproaches || "{}"),
    fairwaysRough: JSON.parse(memo.fairwaysRough || "{}"),
    bunkers: JSON.parse(memo.bunkers || "{}"),
    irrigation: JSON.parse(memo.irrigation || "{}"),
    shopEquipment: JSON.parse(memo.shopEquipment || "{}"),
    projectsAdmin: JSON.parse(memo.projectsAdmin || "{}"),
    pdfGeneratedAt: memo.pdfGeneratedAt ? memo.pdfGeneratedAt.toISOString() : null,
    createdAt: memo.createdAt.toISOString(),
    updatedAt: memo.updatedAt.toISOString(),
  };
}

// GET /api/memos — list all, newest first (excludes pdfData to keep response small)
memosRouter.get("/", async (c) => {
  const memos = await db.memo.findMany({
    orderBy: { date: "desc" },
    select: {
      id: true, date: true, dayType: true, crewCount: true, courseStatus: true,
      overallUpdate: true, quickFlags: true, paulFollowUp: true, tomorrowCarryover: true,
      dailySetup: true, greens: true, teesApproaches: true, fairwaysRough: true,
      bunkers: true, irrigation: true, shopEquipment: true, projectsAdmin: true,
      paulNote: true, pdfGeneratedAt: true, createdAt: true, updatedAt: true,
      // pdfData intentionally excluded — fetched only on single-memo GET
    },
  });
  return c.json({ data: memos.map(parseMemo) });
});

// GET /api/memos/inbox — memos with unread comments (MUST be before /:id)
memosRouter.get("/inbox", async (c) => {
  const memos = await db.memo.findMany({
    where: { comments: { some: { isRead: false } } },
    include: { _count: { select: { comments: { where: { isRead: false } } } } },
    orderBy: { date: "desc" },
  });
  const result: InboxMemoResponse[] = memos.map((m) => ({
    id: m.id,
    date: m.date,
    dayType: m.dayType,
    courseStatus: m.courseStatus,
    overallUpdate: m.overallUpdate,
    unreadCount: m._count.comments,
  }));
  return c.json({ data: result });
});

// GET /api/memos/:id/comments — list all comments for a memo
memosRouter.get("/:id/comments", async (c) => {
  const id = c.req.param("id");
  const comments = await db.comment.findMany({
    where: { memoId: id },
    orderBy: { createdAt: "desc" },
  });
  return c.json({
    data: comments.map((comment): CommentResponse => ({
      ...comment,
      createdAt: comment.createdAt.toISOString(),
    })),
  });
});

// PATCH /api/memos/:id/comments/read-all — mark all comments on a memo as read
memosRouter.patch("/:id/comments/read-all", async (c) => {
  const id = c.req.param("id");
  await db.comment.updateMany({
    where: { memoId: id, isRead: false },
    data: { isRead: true },
  });
  return c.json({ data: { ok: true } });
});

// POST /api/memos/:id/pdf — store base64 PDF
memosRouter.post("/:id/pdf", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ pdfBase64: string }>();
  if (!body.pdfBase64) return c.json({ error: { message: "pdfBase64 required" } }, 400);
  const memo = await db.memo.update({
    where: { id },
    data: {
      pdfData: body.pdfBase64,
      pdfGeneratedAt: new Date(),
    },
  });
  return c.json({ data: { pdfGeneratedAt: memo.pdfGeneratedAt!.toISOString() } });
});

// GET /api/memos/:id/pdf — return PDF file
memosRouter.get("/:id/pdf", async (c) => {
  const id = c.req.param("id");
  const memo = await db.memo.findUnique({ where: { id } });
  if (!memo || !memo.pdfData) return c.json({ error: { message: "PDF not found" } }, 404);
  const buffer = Buffer.from(memo.pdfData, "base64");
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${memo.date}_Bloomingdale_Daily_Memo.pdf"`,
      "Content-Length": buffer.length.toString(),
    },
  });
});

// GET /api/memos/:id
memosRouter.get("/:id", async (c) => {
  const id = c.req.param("id");
  const memo = await db.memo.findUnique({ where: { id } });
  if (!memo) return c.json({ error: { message: "Memo not found" } }, 404);
  return c.json({ data: parseMemo(memo) });
});

// POST /api/memos
memosRouter.post("/", async (c) => {
  const body = await c.req.json();
  const parsed = CreateMemoSchema.parse(body);
  const memo = await db.memo.create({
    data: {
      ...parsed,
      quickFlags: JSON.stringify(parsed.quickFlags),
      dailySetup: JSON.stringify(parsed.dailySetup),
      greens: JSON.stringify(parsed.greens),
      teesApproaches: JSON.stringify(parsed.teesApproaches),
      fairwaysRough: JSON.stringify(parsed.fairwaysRough),
      bunkers: JSON.stringify(parsed.bunkers),
      irrigation: JSON.stringify(parsed.irrigation),
      shopEquipment: JSON.stringify(parsed.shopEquipment),
      projectsAdmin: JSON.stringify(parsed.projectsAdmin),
    },
  });
  return c.json({ data: parseMemo(memo) }, 201);
});

// PUT /api/memos/:id
memosRouter.put("/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();
  const parsed = UpdateMemoSchema.parse(body);

  const updateData: any = { ...parsed };
  if (parsed.quickFlags !== undefined) updateData.quickFlags = JSON.stringify(parsed.quickFlags);
  if (parsed.dailySetup !== undefined) updateData.dailySetup = JSON.stringify(parsed.dailySetup);
  if (parsed.greens !== undefined) updateData.greens = JSON.stringify(parsed.greens);
  if (parsed.teesApproaches !== undefined) updateData.teesApproaches = JSON.stringify(parsed.teesApproaches);
  if (parsed.fairwaysRough !== undefined) updateData.fairwaysRough = JSON.stringify(parsed.fairwaysRough);
  if (parsed.bunkers !== undefined) updateData.bunkers = JSON.stringify(parsed.bunkers);
  if (parsed.irrigation !== undefined) updateData.irrigation = JSON.stringify(parsed.irrigation);
  if (parsed.shopEquipment !== undefined) updateData.shopEquipment = JSON.stringify(parsed.shopEquipment);
  if (parsed.projectsAdmin !== undefined) updateData.projectsAdmin = JSON.stringify(parsed.projectsAdmin);

  try {
    const memo = await db.memo.update({ where: { id }, data: updateData });
    return c.json({ data: parseMemo(memo) });
  } catch {
    return c.json({ error: { message: "Memo not found" } }, 404);
  }
});

// DELETE /api/memos/:id
memosRouter.delete("/:id", async (c) => {
  const id = c.req.param("id");
  try {
    await db.memo.delete({ where: { id } });
  } catch {
    return c.json({ error: { message: "Memo not found" } }, 404);
  }
  return c.json(null, 204);
});
