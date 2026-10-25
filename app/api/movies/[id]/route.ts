import { NextResponse } from "next/server";
import { deleteMovie, updateMovie } from "@/lib/store";
import { cleanText } from "@/lib/sanitize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;

  try {
    const body = await request.json();
    const patch: { watched?: boolean; watchedAt?: string | null; note?: string | null } = {};

    if (typeof body?.watched === "boolean") {
      patch.watched = body.watched;
      patch.watchedAt = body.watched ? new Date().toISOString() : null;
    }
    if (typeof body?.note === "string") {
      patch.note = cleanText(body.note, 300) || null;
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: "Nothing to change." }, { status: 400 });
    }

    const movie = await updateMovie(id, patch);
    if (!movie) {
      return NextResponse.json({ error: "That film is not on the shelf." }, { status: 404 });
    }

    return NextResponse.json({ movie });
  } catch (error) {
    console.error("[movieclub] could not update the film", error);
    return NextResponse.json({ error: "That film would not budge." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;

  try {
    const removed = await deleteMovie(id);
    if (!removed) {
      return NextResponse.json({ error: "That film is not on the shelf." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[movieclub] could not remove the film", error);
    return NextResponse.json({ error: "That film is stuck to the shelf." }, { status: 500 });
  }
}
