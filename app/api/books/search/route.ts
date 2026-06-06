import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

const SORT_FIELDS = ["title", "publishedYear", "createdAt"] as const;
type SortField = (typeof SORT_FIELDS)[number];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") ?? undefined;
    const genre = searchParams.get("genre") ?? undefined;
    const authorName = searchParams.get("authorName") ?? undefined;
    const authorId = searchParams.get("authorId") ?? undefined;

    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get("limit") ?? "10", 10) || 10)
    );

    const sortByParam = searchParams.get("sortBy") ?? "createdAt";
    const sortBy: SortField = SORT_FIELDS.includes(sortByParam as SortField)
      ? (sortByParam as SortField)
      : "createdAt";

    const orderParam = searchParams.get("order") ?? "desc";
    const order: Prisma.SortOrder = orderParam === "asc" ? "asc" : "desc";

    const where: Prisma.BookWhereInput = {};

    if (search) {
      where.title = { contains: search, mode: "insensitive" };
    }

    if (genre) {
      where.genre = genre;
    }

    if (authorName) {
      where.author = {
        name: { contains: authorName, mode: "insensitive" },
      };
    }

    if (authorId) {
      where.authorId = authorId;
    }

    const [total, data] = await Promise.all([
      prisma.book.count({ where }),
      prisma.book.findMany({
        where,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { [sortBy]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const totalPages = Math.ceil(total / limit) || 0;

    return NextResponse.json({
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Error al buscar libros" },
      { status: 500 }
    );
  }
}
