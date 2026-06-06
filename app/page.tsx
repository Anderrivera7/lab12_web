"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Nav } from "@/components/Nav";

type Author = {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  nationality: string | null;
  birthYear: number | null;
  books: unknown[];
  _count: { books: number };
};

type AuthorForm = {
  name: string;
  email: string;
  bio: string;
  nationality: string;
  birthYear: string;
};

const emptyForm: AuthorForm = {
  name: "",
  email: "",
  bio: "",
  nationality: "",
  birthYear: "",
};

export default function HomePage() {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<AuthorForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadAuthors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/authors");
      const data = await res.json();
      setAuthors(Array.isArray(data) ? data : []);
    } catch {
      setError("Error al cargar autores");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuthors();
  }, [loadAuthors]);

  const totalBooks = authors.reduce((sum, a) => sum + a._count.books, 0);

  function startEdit(author: Author) {
    setEditingId(author.id);
    setForm({
      name: author.name,
      email: author.email,
      bio: author.bio ?? "",
      nationality: author.nationality ?? "",
      birthYear: author.birthYear?.toString() ?? "",
    });
    setError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const payload = {
      name: form.name,
      email: form.email,
      bio: form.bio || undefined,
      nationality: form.nationality || undefined,
      birthYear: form.birthYear ? parseInt(form.birthYear) : undefined,
    };

    try {
      const url = editingId ? `/api/authors/${editingId}` : "/api/authors";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al guardar autor");
        return;
      }
      cancelEdit();
      await loadAuthors();
    } catch {
      setError("Error al guardar autor");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`¿Eliminar a ${name}? Se eliminarán también sus libros.`)) return;
    const res = await fetch(`/api/authors/${id}`, { method: "DELETE" });
    if (res.ok) loadAuthors();
    else {
      const data = await res.json();
      setError(data.error ?? "Error al eliminar");
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          Dashboard de Autores
        </h1>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total autores" value={authors.length} />
          <StatCard label="Total libros" value={totalBooks} />
          <StatCard
            label="Promedio libros/autor"
            value={
              authors.length
                ? Math.round((totalBooks / authors.length) * 10) / 10
                : 0
            }
          />
        </div>

        <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-semibold">
            {editingId ? "Editar autor" : "Crear autor"}
          </h2>
          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              {error}
            </p>
          )}
          <form
            onSubmit={handleSubmit}
            className="grid gap-4 sm:grid-cols-2"
          >
            <Input
              label="Nombre *"
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
              required
            />
            <Input
              label="Email *"
              type="email"
              value={form.email}
              onChange={(v) => setForm({ ...form, email: v })}
              required
            />
            <Input
              label="Nacionalidad"
              value={form.nationality}
              onChange={(v) => setForm({ ...form, nationality: v })}
            />
            <Input
              label="Año de nacimiento"
              type="number"
              value={form.birthYear}
              onChange={(v) => setForm({ ...form, birthYear: v })}
            />
            <div className="sm:col-span-2">
              <Input
                label="Biografía"
                value={form.bio}
                onChange={(v) => setForm({ ...form, bio: v })}
              />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                {submitting ? "Guardando..." : editingId ? "Actualizar" : "Crear autor"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="border-b border-zinc-200 px-6 py-4 text-xl font-semibold dark:border-zinc-800">
            Autores registrados
          </h2>
          {loading ? (
            <p className="px-6 py-8 text-zinc-500">Cargando autores...</p>
          ) : authors.length === 0 ? (
            <p className="px-6 py-8 text-zinc-500">No hay autores registrados.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
                  <tr>
                    <th className="px-6 py-3 font-medium">Nombre</th>
                    <th className="px-6 py-3 font-medium">Email</th>
                    <th className="px-6 py-3 font-medium">Libros</th>
                    <th className="px-6 py-3 font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {authors.map((author) => (
                    <tr
                      key={author.id}
                      className="border-b border-zinc-100 dark:border-zinc-800"
                    >
                      <td className="px-6 py-4 font-medium">{author.name}</td>
                      <td className="px-6 py-4 text-zinc-600 dark:text-zinc-400">
                        {author.email}
                      </td>
                      <td className="px-6 py-4">{author._count.books}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/authors/${author.id}`}
                            className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 hover:bg-blue-200 dark:bg-blue-950 dark:text-blue-200"
                          >
                            Ver detalle
                          </Link>
                          <Link
                            href={`/books?authorId=${author.id}`}
                            className="rounded bg-green-100 px-2 py-1 text-xs font-medium text-green-800 hover:bg-green-200 dark:bg-green-950 dark:text-green-200"
                          >
                            Ver libros
                          </Link>
                          <button
                            onClick={() => startEdit(author)}
                            className="rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-200"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => handleDelete(author.id, author.name)}
                            className="rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-800 hover:bg-red-200 dark:bg-red-950 dark:text-red-200"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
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
      <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {label}
      </span>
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
