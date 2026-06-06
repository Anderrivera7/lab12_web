"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Nav } from "@/components/Nav";

type Author = {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  nationality: string | null;
  birthYear: number | null;
  books: Book[];
};

type Book = {
  id: string;
  title: string;
  publishedYear: number | null;
  genre: string | null;
  pages: number | null;
};

type Stats = {
  authorId: string;
  authorName: string;
  totalBooks: number;
  firstBook: { title: string; year: number | null } | null;
  latestBook: { title: string; year: number | null } | null;
  averagePages: number;
  genres: string[];
  longestBook: { title: string; pages: number | null } | null;
  shortestBook: { title: string; pages: number | null } | null;
};

type AuthorForm = {
  name: string;
  email: string;
  bio: string;
  nationality: string;
  birthYear: string;
};

type BookForm = {
  title: string;
  description: string;
  isbn: string;
  publishedYear: string;
  genre: string;
  pages: string;
};

export default function AuthorDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [author, setAuthor] = useState<Author | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showBookForm, setShowBookForm] = useState(false);

  const [authorForm, setAuthorForm] = useState<AuthorForm>({
    name: "",
    email: "",
    bio: "",
    nationality: "",
    birthYear: "",
  });

  const [bookForm, setBookForm] = useState<BookForm>({
    title: "",
    description: "",
    isbn: "",
    publishedYear: "",
    genre: "",
    pages: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [authorRes, statsRes] = await Promise.all([
        fetch(`/api/authors/${id}`),
        fetch(`/api/authors/${id}/stats`),
      ]);

      if (!authorRes.ok) {
        setError("Autor no encontrado");
        return;
      }

      const authorData = await authorRes.json();
      const statsData = statsRes.ok ? await statsRes.json() : null;

      setAuthor(authorData);
      setStats(statsData);
      setAuthorForm({
        name: authorData.name,
        email: authorData.email,
        bio: authorData.bio ?? "",
        nationality: authorData.nationality ?? "",
        birthYear: authorData.birthYear?.toString() ?? "",
      });
    } catch {
      setError("Error al cargar datos del autor");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAuthorUpdate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const res = await fetch(`/api/authors/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: authorForm.name,
        email: authorForm.email,
        bio: authorForm.bio || undefined,
        nationality: authorForm.nationality || undefined,
        birthYear: authorForm.birthYear
          ? parseInt(authorForm.birthYear)
          : undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Error al actualizar autor");
    } else {
      await loadData();
    }
    setSubmitting(false);
  }

  async function handleAddBook(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const res = await fetch("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: bookForm.title,
        description: bookForm.description || undefined,
        isbn: bookForm.isbn || undefined,
        publishedYear: bookForm.publishedYear
          ? parseInt(bookForm.publishedYear)
          : undefined,
        genre: bookForm.genre || undefined,
        pages: bookForm.pages ? parseInt(bookForm.pages) : undefined,
        authorId: id,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Error al crear libro");
    } else {
      setBookForm({
        title: "",
        description: "",
        isbn: "",
        publishedYear: "",
        genre: "",
        pages: "",
      });
      setShowBookForm(false);
      await loadData();
    }
    setSubmitting(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <Nav />
        <p className="px-4 py-16 text-center text-zinc-500">Cargando autor...</p>
      </div>
    );
  }

  if (!author) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <Nav />
        <p className="px-4 py-16 text-center text-red-600">{error || "Autor no encontrado"}</p>
        <div className="text-center">
          <Link href="/" className="text-blue-600 hover:underline">Volver al inicio</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Link href="/" className="mb-4 inline-block text-sm text-blue-600 hover:underline">
          ← Volver a autores
        </Link>

        <h1 className="mb-2 text-3xl font-bold">{author.name}</h1>
        <p className="mb-6 text-zinc-500">{author.email}</p>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-semibold">Información del autor</h2>
            <dl className="space-y-2 text-sm">
              <div><dt className="text-zinc-500">Nacionalidad</dt><dd>{author.nationality ?? "—"}</dd></div>
              <div><dt className="text-zinc-500">Año de nacimiento</dt><dd>{author.birthYear ?? "—"}</dd></div>
              <div><dt className="text-zinc-500">Biografía</dt><dd>{author.bio ?? "—"}</dd></div>
            </dl>
          </section>

          {stats && (
            <section className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 text-xl font-semibold">Estadísticas</h2>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <Stat label="Total libros" value={stats.totalBooks} />
                <Stat label="Promedio páginas" value={stats.averagePages} />
                <Stat label="Primer libro" value={stats.firstBook ? `${stats.firstBook.title} (${stats.firstBook.year})` : "—"} />
                <Stat label="Último libro" value={stats.latestBook ? `${stats.latestBook.title} (${stats.latestBook.year})` : "—"} />
                <Stat label="Libro más largo" value={stats.longestBook ? `${stats.longestBook.title} (${stats.longestBook.pages} p.)` : "—"} />
                <Stat label="Libro más corto" value={stats.shortestBook ? `${stats.shortestBook.title} (${stats.shortestBook.pages} p.)` : "—"} />
                <div className="sm:col-span-2">
                  <dt className="text-zinc-500">Géneros</dt>
                  <dd>{stats.genres.length ? stats.genres.join(", ") : "—"}</dd>
                </div>
              </dl>
            </section>
          )}
        </div>

        <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-semibold">Editar autor</h2>
          <form onSubmit={handleAuthorUpdate} className="grid gap-4 sm:grid-cols-2">
            <Input label="Nombre" value={authorForm.name} onChange={(v) => setAuthorForm({ ...authorForm, name: v })} required />
            <Input label="Email" type="email" value={authorForm.email} onChange={(v) => setAuthorForm({ ...authorForm, email: v })} required />
            <Input label="Nacionalidad" value={authorForm.nationality} onChange={(v) => setAuthorForm({ ...authorForm, nationality: v })} />
            <Input label="Año nacimiento" type="number" value={authorForm.birthYear} onChange={(v) => setAuthorForm({ ...authorForm, birthYear: v })} />
            <div className="sm:col-span-2">
              <Input label="Biografía" value={authorForm.bio} onChange={(v) => setAuthorForm({ ...authorForm, bio: v })} />
            </div>
            <button type="submit" disabled={submitting} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 sm:col-span-2 sm:w-fit">
              {submitting ? "Guardando..." : "Guardar cambios"}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
            <h2 className="text-xl font-semibold">Libros ({author.books.length})</h2>
            <button
              onClick={() => setShowBookForm(!showBookForm)}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
            >
              {showBookForm ? "Cancelar" : "+ Agregar libro"}
            </button>
          </div>

          {showBookForm && (
            <form onSubmit={handleAddBook} className="grid gap-4 border-b border-zinc-200 p-6 sm:grid-cols-2 dark:border-zinc-800">
              <Input label="Título *" value={bookForm.title} onChange={(v) => setBookForm({ ...bookForm, title: v })} required />
              <Input label="ISBN" value={bookForm.isbn} onChange={(v) => setBookForm({ ...bookForm, isbn: v })} />
              <Input label="Género" value={bookForm.genre} onChange={(v) => setBookForm({ ...bookForm, genre: v })} />
              <Input label="Año" type="number" value={bookForm.publishedYear} onChange={(v) => setBookForm({ ...bookForm, publishedYear: v })} />
              <Input label="Páginas" type="number" value={bookForm.pages} onChange={(v) => setBookForm({ ...bookForm, pages: v })} />
              <div className="sm:col-span-2">
                <Input label="Descripción" value={bookForm.description} onChange={(v) => setBookForm({ ...bookForm, description: v })} />
              </div>
              <button type="submit" disabled={submitting} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white sm:col-span-2 sm:w-fit dark:bg-zinc-100 dark:text-zinc-900">
                Crear libro
              </button>
            </form>
          )}

          {author.books.length === 0 ? (
            <p className="px-6 py-8 text-zinc-500">Este autor aún no tiene libros.</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {author.books.map((book) => (
                <div key={book.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="font-medium">{book.title}</p>
                    <p className="text-sm text-zinc-500">
                      {book.genre ?? "Sin género"} · {book.publishedYear ?? "—"} · {book.pages ?? "—"} págs.
                    </p>
                  </div>
                  <Link href="/books" className="text-xs text-blue-600 hover:underline">
                    Ver en libros
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-zinc-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
      />
    </label>
  );
}
