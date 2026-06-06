"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Nav } from "@/components/Nav";

type Author = { id: string; name: string; email: string };

type Book = {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  publishedYear: number | null;
  genre: string | null;
  pages: number | null;
  authorId: string;
  author: Author;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

type BookForm = {
  title: string;
  description: string;
  isbn: string;
  publishedYear: string;
  genre: string;
  pages: string;
  authorId: string;
};

const emptyForm: BookForm = {
  title: "",
  description: "",
  isbn: "",
  publishedYear: "",
  genre: "",
  pages: "",
  authorId: "",
};

export default function BooksPage() {
  const searchParams = useSearchParams();
  const initialAuthorId = searchParams.get("authorId") ?? "";

  const [books, setBooks] = useState<Book[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorIdFilter, setAuthorIdFilter] = useState(initialAuthorId);
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [form, setForm] = useState<BookForm>({
    ...emptyForm,
    authorId: initialAuthorId,
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadAuthors = useCallback(async () => {
    const res = await fetch("/api/authors");
    const data = await res.json();
    if (Array.isArray(data)) setAuthors(data);
  }, []);

  const loadGenres = useCallback(async () => {
    const res = await fetch("/api/books/search?limit=50");
    const data = await res.json();
    const unique = [
      ...new Set(
        (data.data as Book[])
          .map((b) => b.genre)
          .filter((g): g is string => Boolean(g))
      ),
    ].sort();
    setGenres(unique);
  }, []);

  const searchBooks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "10",
        sortBy,
        order,
      });
      if (search) params.set("search", search);
      if (genre) params.set("genre", genre);
      if (authorName) params.set("authorName", authorName);
      if (authorIdFilter) params.set("authorId", authorIdFilter);

      const res = await fetch(`/api/books/search?${params}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Error en la búsqueda");
        return;
      }

      setBooks(data.data as Book[]);
      setPagination(data.pagination);
    } catch {
      setError("Error al buscar libros");
    } finally {
      setLoading(false);
    }
  }, [search, genre, authorName, authorIdFilter, sortBy, order, page]);

  useEffect(() => {
    loadAuthors();
    loadGenres();
  }, [loadAuthors, loadGenres]);

  useEffect(() => {
    const timer = setTimeout(searchBooks, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [searchBooks, search]);

  function startEdit(book: Book) {
    setEditingId(book.id);
    setForm({
      title: book.title,
      description: book.description ?? "",
      isbn: book.isbn ?? "",
      publishedYear: book.publishedYear?.toString() ?? "",
      genre: book.genre ?? "",
      pages: book.pages?.toString() ?? "",
      authorId: book.authorId,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ ...emptyForm, authorId: initialAuthorId });
    setError("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const payload = {
      title: form.title,
      description: form.description || undefined,
      isbn: form.isbn || undefined,
      publishedYear: form.publishedYear
        ? parseInt(form.publishedYear)
        : undefined,
      genre: form.genre || undefined,
      pages: form.pages ? parseInt(form.pages) : undefined,
      authorId: form.authorId,
    };

    try {
      const url = editingId ? `/api/books/${editingId}` : "/api/books";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al guardar libro");
        return;
      }
      cancelEdit();
      await searchBooks();
      await loadGenres();
    } catch {
      setError("Error al guardar libro");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string, title: string) {
    if (!confirm(`¿Eliminar "${title}"?`)) return;
    const res = await fetch(`/api/books/${id}`, { method: "DELETE" });
    if (res.ok) {
      searchBooks();
      loadGenres();
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold">Búsqueda de Libros</h1>

        <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-semibold">
            {editingId ? "Editar libro" : "Crear libro"}
          </h2>
          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              {error}
            </p>
          )}
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Título *" value={form.title} onChange={(v) => setForm({ ...form, title: v })} required />
            <Field label="Autor *" select value={form.authorId} onChange={(v) => setForm({ ...form, authorId: v })} required options={authors.map((a) => ({ value: a.id, label: a.name }))} />
            <Field label="ISBN" value={form.isbn} onChange={(v) => setForm({ ...form, isbn: v })} />
            <Field label="Género" value={form.genre} onChange={(v) => setForm({ ...form, genre: v })} />
            <Field label="Año publicación" type="number" value={form.publishedYear} onChange={(v) => setForm({ ...form, publishedYear: v })} />
            <Field label="Páginas" type="number" value={form.pages} onChange={(v) => setForm({ ...form, pages: v })} />
            <div className="sm:col-span-2">
              <Field label="Descripción" value={form.description} onChange={(v) => setForm({ ...form, description: v })} />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <button type="submit" disabled={submitting} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900">
                {submitting ? "Guardando..." : editingId ? "Actualizar" : "Crear libro"}
              </button>
              {editingId && (
                <button type="button" onClick={cancelEdit} className="rounded-lg border px-4 py-2 text-sm dark:border-zinc-700">
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="mb-6 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Buscar por título" value={search} onChange={setSearch} placeholder="Ej: amor" />
            <Field label="Género" select value={genre} onChange={(v) => { setGenre(v); setPage(1); }} options={[{ value: "", label: "Todos" }, ...genres.map((g) => ({ value: g, label: g }))]} />
            <Field label="Autor (nombre)" value={authorName} onChange={(v) => { setAuthorName(v); setPage(1); }} placeholder="Ej: García" />
            <Field label="Autor (lista)" select value={authorIdFilter} onChange={(v) => { setAuthorIdFilter(v); setPage(1); }} options={[{ value: "", label: "Todos" }, ...authors.map((a) => ({ value: a.id, label: a.name }))]} />
            <Field label="Ordenar por" select value={sortBy} onChange={(v) => { setSortBy(v); setPage(1); }} options={[
              { value: "createdAt", label: "Fecha creación" },
              { value: "title", label: "Título" },
              { value: "publishedYear", label: "Año publicación" },
            ]} />
            <Field label="Orden" select value={order} onChange={(v) => { setOrder(v); setPage(1); }} options={[
              { value: "desc", label: "Descendente" },
              { value: "asc", label: "Ascendente" },
            ]} />
          </div>
          <p className="mt-4 text-sm text-zinc-500">
            {loading ? "Buscando..." : `${pagination.total} resultado(s) encontrado(s)`}
          </p>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          {loading ? (
            <p className="px-6 py-8 text-zinc-500">Cargando libros...</p>
          ) : books.length === 0 ? (
            <p className="px-6 py-8 text-zinc-500">No se encontraron libros.</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {books.map((book) => (
                <div key={book.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-semibold">{book.title}</h3>
                    <p className="text-sm text-zinc-500">
                      {book.author.name} · {book.genre ?? "Sin género"} · {book.publishedYear ?? "—"} · {book.pages ?? "—"} págs.
                    </p>
                    {book.description && (
                      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{book.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button onClick={() => startEdit(book)} className="rounded bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">Editar</button>
                    <button onClick={() => handleDelete(book.id, book.title)} className="rounded bg-red-100 px-3 py-1 text-xs font-medium text-red-800">Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-zinc-200 px-6 py-4 dark:border-zinc-800">
              <button
                disabled={!pagination.hasPrev}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40 dark:border-zinc-700"
              >
                Anterior
              </button>
              <span className="text-sm text-zinc-500">
                Página {pagination.page} de {pagination.totalPages}
              </span>
              <button
                disabled={!pagination.hasNext}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40 dark:border-zinc-700"
              >
                Siguiente
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
  select,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  select?: boolean;
  options?: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">{label}</span>
      {select && options ? (
        <select
          value={value}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          value={value}
          required={required}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />
      )}
    </label>
  );
}
