import { NextResponse } from "next/server";
import { deleteMovie, setSeasonsWatched, setWatched, updateMovie } from "@/lib/store";
import { cleanText } from "@/lib/sanitize";
import type { Movie } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;

  try {
    const body = await request.json();
    let movie: Movie | null = null;

    if (typeof body?.watched === "boolean") {
      movie = await setWatched(id, body.watched);
    } else if (typeof body?.seasonsWatched === "number") {
      movie = await setSeasonsWatched(id, body.seasonsWatched);
    } else if (typeof body?.note === "string") {
      movie = await updateMovie(id, { note: cleanText(body.note, 300) || null });
    } else {
      return NextResponse.json({ error: "Nothing to change." }, { status: 400 });
    }

    if (!movie) {
      return NextResponse.json(
        { error: "That title is not on the shelf, or does not track seasons." },
        { status: 404 },
      );
    }

    return NextResponse.json({ movie });
  } catch (error) {
    console.error("[movieclub] could not update the title", error);
    return NextResponse.json({ error: "That title would not budge." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;

  try {
    const removed = await deleteMovie(id);
    if (!removed) {
      return NextResponse.json({ error: "That title is not on the shelf." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[movieclub] could not remove the title", error);
    return NextResponse.json({ error: "That title is stuck to the shelf." }, { status: 500 });
  }
}
