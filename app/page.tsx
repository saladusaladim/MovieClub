import { ClubApp } from "@/components/ClubApp";
import { loadShelf } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const shelf = await loadShelf();

  return <ClubApp initialMovies={shelf.movies} storage={shelf.storage} />;
}
