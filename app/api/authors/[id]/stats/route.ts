import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const author = await prisma.author.findUnique({
      where: { id },
      include: { books: true },
    });

    if (!author) {
      return NextResponse.json(
        { error: "Autor no encontrado" },
        { status: 404 }
      );
    }

    const { books } = author;
    const booksWithYear = books.filter((book) => book.publishedYear != null);
    const booksWithPages = books.filter((book) => book.pages != null);

    const sortedByYear = [...booksWithYear].sort(
      (a, b) => (a.publishedYear ?? 0) - (b.publishedYear ?? 0)
    );

    const first = sortedByYear[0];
    const latest = sortedByYear[sortedByYear.length - 1];

    const genres = [
      ...new Set(books.map((book) => book.genre).filter(Boolean)),
    ] as string[];

    const longest = booksWithPages.reduce<(typeof booksWithPages)[0] | null>(
      (best, book) =>
        !best || (book.pages ?? 0) > (best.pages ?? 0) ? book : best,
      null
    );

    const shortest = booksWithPages.reduce<(typeof booksWithPages)[0] | null>(
      (best, book) =>
        !best || (book.pages ?? 0) < (best.pages ?? 0) ? book : best,
      null
    );

    const averagePages =
      booksWithPages.length > 0
        ? Math.round(
            booksWithPages.reduce((sum, book) => sum + (book.pages ?? 0), 0) /
              booksWithPages.length
          )
        : 0;

    return NextResponse.json({
      authorId: author.id,
      authorName: author.name,
      totalBooks: books.length,
      firstBook: first
        ? { title: first.title, year: first.publishedYear }
        : null,
      latestBook: latest
        ? { title: latest.title, year: latest.publishedYear }
        : null,
      averagePages,
      genres,
      longestBook: longest
        ? { title: longest.title, pages: longest.pages }
        : null,
      shortestBook: shortest
        ? { title: shortest.title, pages: shortest.pages }
        : null,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Error al obtener estadísticas del autor" },
      { status: 500 }
    );
  }
}
