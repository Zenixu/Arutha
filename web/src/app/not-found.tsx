import Link from "next/link";

export default function NotFound() {
  return (
    <main className="aurora grid min-h-dvh place-items-center px-4">
      <div className="panel panel-glow max-w-md p-8 text-center">
        <p className="gold-text text-5xl font-black">404</p>
        <h1 className="mt-3 text-xl font-bold text-white">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-mist">
          Tautan yang kamu tuju tidak ada atau sudah dipindahkan.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-gradient-to-b from-aurum to-aurum2 px-6 py-3 text-sm font-semibold text-void transition hover:brightness-110"
        >
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
