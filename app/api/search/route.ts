import { NextResponse } from "next/server";
import { searchFilms } from "@/lib/wikipedia";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";

  if (query.trim().length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchFilms(query);
    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch (error) {
    console.error("[movieclub] film search failed", error);
    return NextResponse.json(
      { results: [], error: "The film index is having a lie-down. Try again in a moment." },
      { status: 502 },
    );
  }
}
