import { NextResponse } from "next/server";
import { cleanPoster, cleanText } from "@/lib/sanitize";
import { addMovie, loadShelf } from "@/lib/store";
import type { Movie } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const shelf = await loadShelf();
    return NextResponse.json(shelf, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[movieclub] could not read the shelf", error);
    return NextResponse.json({ error: "The shelf is stuck." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const title = cleanText(body?.title, 160);
    if (!title) {
      return NextResponse.json({ error: "A film needs a title." }, { status: 400 });
    }

    const movie = await addMovie({
      title,
      year: cleanText(body?.year, 8) || null,
      poster: cleanPoster(body?.poster),
      director: cleanText(body?.director, 120) || null,
      blurb: cleanText(body?.blurb, 400) || null,
      link: cleanText(body?.link, 500) || null,
      recommendedByMalu: Boolean(body?.recommendedByMalu),
      addedBy: cleanText(body?.addedBy, 40) || "Someone",
      note: cleanText(body?.note, 300) || null,
    } satisfies Omit<Movie, "id" | "createdAt" | "watched" | "watchedAt">);

    return NextResponse.json({ movie }, { status: 201 });
  } catch (error) {
    console.error("[movieclub] could not add the film", error);
    return NextResponse.json({ error: "That film slipped off the shelf." }, { status: 500 });
  }
}
