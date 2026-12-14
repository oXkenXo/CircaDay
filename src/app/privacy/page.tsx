import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privasi",
};

/**
 * Halaman Privasi & Disclaimer Medis (FR-43, FRONTEND.md 8.7).
 * Kolom bacaan 680px, rata kiri, tanpa panel dan tanpa grid titik.
 */
export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-[680px] px-4 md:px-6 pt-8 lg:pt-12 flex flex-col gap-6 text-ink">
      <h1 className="text-page-title">Privasi dan batas penggunaan</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-section-title">Bukan alat medis</h2>
        <p className="text-[16px] lg:text-[17px] leading-[1.6]">
          CircaDay adalah alat bantu refleksi diri untuk memetakan kebiasaan harian
          dan dampaknya terhadap ritme energi. Kurva energi berasal dari model
          heuristik dengan konstanta transparan yang dapat dilihat dan dikalibrasi,
          sedangkan tingkat lelah dari kamera hanya bersifat indikatif. Aplikasi ini
          tidak memberikan diagnosis, pengobatan, ataupun saran medis.
        </p>
      </section>

      <section className="flex flex-col gap-3 pt-4 border-t border-border">
        <h2 className="text-section-title">Aliran data di CircaDay</h2>
        <p className="text-[16px] text-ink-2">
          Kami merancang aplikasi ini dengan prinsip minimasi data dan pemrosesan lokal.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[15px]">
            <thead>
              <tr className="border-b border-border text-ink-2">
                <th className="py-2.5 pr-4 font-medium">Jenis data</th>
                <th className="py-2.5 px-4 font-medium">Diproses di</th>
                <th className="py-2.5 pl-4 font-medium">Dikirim ke server?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="py-3 pr-4">Video kamera dan audio mikrofon</td>
                <td className="py-3 px-4">Browser perangkatmu</td>
                <td className="py-3 pl-4 font-medium">Tidak pernah</td>
              </tr>
              <tr>
                <td className="py-3 pr-4">
                  Ringkasan angka (tidur, kafein, layar, tingkat lelah, kategori bising)
                </td>
                <td className="py-3 px-4">Browser perangkatmu</td>
                <td className="py-3 pl-4">
                  Ya, hanya saat meminta saran <abbr className="acronym">AI</abbr> atau sinkronisasi akun
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4">Judul tugas</td>
                <td className="py-3 px-4">Browser perangkatmu</td>
                <td className="py-3 pl-4">
                  Ya, saat memakai “Atur jadwal otomatis” atau sinkronisasi akun
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4">Catatan harian (maks 280 karakter)</td>
                <td className="py-3 px-4">Browser perangkatmu</td>
                <td className="py-3 pl-4">
                  Hanya jika kamu menyalakan sakelar di Pengaturan (bawaan nonaktif)
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4">Log telemetri sistem</td>
                <td className="py-3 px-4">Server</td>
                <td className="py-3 pl-4">
                  Hanya angka jumlah, panjang teks, status, latensi, dan hash{" "}
                  <abbr className="acronym">IP</abbr> satu arah (tanpa teks bebas)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3 pt-4 border-t border-border">
        <h2 className="text-section-title">Kontrol hapus data</h2>
        <p className="text-[16px] lg:text-[17px] leading-[1.6]">
          Kamu bisa menghapus seluruh data lokal kapan saja di halaman{" "}
          <Link href="/settings" className="text-ink link-clean">
            Pengaturan
          </Link>
          . Jika kamu memakai akun, fitur “Hapus semua data” akan menghapus daftar
          tugas, riwayat harian, profil, dan akunmu secara permanen dari basis data
          kami.
        </p>
      </section>

      <p className="text-[14px] text-ink-2 pt-4 border-t border-border">
        Terakhir diperbarui: 14 Desember 2026.
      </p>
    </article>
  );
}
