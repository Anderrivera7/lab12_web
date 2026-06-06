import { Suspense } from "react";
import BooksPage from "./BooksPageClient";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-zinc-500">
          Cargando libros...
        </div>
      }
    >
      <BooksPage />
    </Suspense>
  );
}
