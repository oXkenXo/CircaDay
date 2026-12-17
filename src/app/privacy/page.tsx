import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/shell/PageTransition";
import { SensorFlowStage } from "@/components/landing/SensorFlowStage";

export const metadata: Metadata = {
  title: "Privasi",
};

const TOC = [
  { id: "bukan-medis", label: "Bukan alat medis" },
  { id: "aliran-sensor", label: "Alur sensor & data" },
  { id: "diagram-aliran", label: "Diagram aliran data" },
  { id: "rincian-data", label: "Rincian tabel data" },
  { id: "kontrol-hapus", label: "Kontrol hapus data" },
];

/**
 * Halaman Privasi & Disclaimer Medis (FR-43, FRONTEND.md 8.7 & DESIGN.md 12):
 * SensorFlowStage (reuse dari landing, animasi terus bergerak) di atas sebagai ringkasan visual,
 * daftar isi sticky 3/12 kiri + kolom bacaan 9/12, vektor `jejak-bit` di ruang sepi, tabel radius 4px.
 */
export default function PrivacyPage() {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-8 lg:pt-12 pb-20 text-ink">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
          <div className="lg:col-span-7 flex flex-col gap-3 max-w-[64ch]">
            <h1 className="text-page-title text-ink">
              Privasi{" "}
              <span className="font-normal text-ink-2">
                dan batas penggunaan
              </span>
            </h1>
            <p className="text-[17px] text-ink-2 leading-[1.6]">
              Kamera dan mikrofon bekerja di perangkatmu, bukan di server.
              Halaman ini menjelaskan data apa yang keluar, apa yang tidak, dan
              cara menghapusnya.
            </p>
          </div>

          <dl className="lg:col-span-5 grid grid-cols-3 gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-border lg:pl-6 tabular">
            <div>
              <dt className="text-[14px] text-ink-2">Video diunggah</dt>
              <dd className="font-display font-bold text-[22px] text-ink leading-tight mt-0.5">
                0 byte
              </dd>
            </div>
            <div>
              <dt className="text-[14px] text-ink-2">Sensor lokal</dt>
              <dd className="font-display font-bold text-[22px] text-ink leading-tight mt-0.5">
                100%
              </dd>
            </div>
            <div>
              <dt className="text-[14px] text-ink-2">Hapus data</dt>
              <dd className="font-display font-bold text-[22px] text-ink leading-tight mt-0.5">
                1 klik
              </dd>
            </div>
          </dl>
        </div>

        {/* Ringkasan visual alur sensor & privasi (reuse dari landing, terus bergerak) */}
        <section id="aliran-sensor" className="scroll-mt-24 mt-8 lg:mt-10">
          <SensorFlowStage />
        </section>

        <div className="mt-10 lg:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Daftar isi sticky kiri (3/12) */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <nav
              aria-label="Daftar isi halaman privasi"
              className="flex flex-col gap-1 border-l border-border"
            >
              {TOC.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="pl-4 py-2 text-[15px] text-ink-2 hover:text-ink no-underline transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </aside>

          {/* Kolom bacaan (9/12, prosa 64ch) */}
          <article className="lg:col-span-9 max-w-[820px] flex flex-col gap-8">
            <section
              id="bukan-medis"
              className="scroll-mt-24 flex flex-col gap-3 max-w-[64ch]"
            >
              <h2 className="text-section-title text-ink">Bukan alat medis</h2>
              <p className="text-[16px] lg:text-[17px] leading-[1.65] text-ink-2">
                CircaDay adalah alat bantu refleksi diri untuk memetakan
                kebiasaan harian dan dampaknya terhadap ritme energi. Kurva
                energi berasal dari model heuristik dengan konstanta transparan
                yang dapat dilihat dan dikalibrasi, sedangkan tingkat lelah dari
                kamera menjadi sinyal untuk refleksi, bukan ukuran klinis.
                Aplikasi ini tidak memberikan diagnosis, pengobatan, ataupun
                saran medis.
              </p>
            </section>

            <hr className="border-t border-border" />

            <section
              id="diagram-aliran"
              className="scroll-mt-24 flex flex-col gap-4"
            >
              <h2 className="text-section-title text-ink">
                Diagram aliran data
              </h2>
              <p className="text-[16px] text-ink-2 leading-[1.6] max-w-[64ch]">
                Ringkasan di atas adalah alurnya: video dan suara berhenti di
                browser, yang dikirim hanya ringkasan angka. Rincian tiap jenis
                data ada di tabel di bawah.
              </p>
            </section>

            <section
              id="rincian-data"
              className="scroll-mt-24 flex flex-col gap-4 pt-2"
            >
              <h2 className="text-section-title text-ink">Rincian tabel data</h2>
              <div className="rounded-[4px] border border-border bg-surface overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[15px]">
                    <thead>
                      <tr className="border-b border-border text-ink-2">
                        <th className="py-2.5 pr-4 pl-4 font-medium">
                          Jenis data
                        </th>
                        <th className="py-2.5 px-4 font-medium">Diproses di</th>
                        <th className="py-2.5 pl-4 pr-4 font-medium">
                          Dikirim ke server?
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      <tr>
                        <td className="py-3.5 pr-4 pl-4">
                          Video kamera dan audio mikrofon
                        </td>
                        <td className="py-3.5 px-4">Browser perangkatmu</td>
                        <td className="py-3.5 pl-4 pr-4 font-medium text-ink">
                          Tidak pernah
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3.5 pr-4 pl-4">
                          Ringkasan angka (tidur, kafein, layar, tingkat lelah,
                          kategori bising)
                        </td>
                        <td className="py-3.5 px-4">Browser perangkatmu</td>
                        <td className="py-3.5 pl-4 pr-4 text-ink-2">
                          Ya, hanya saat meminta saran AI atau sinkronisasi
                          akun
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3.5 pr-4 pl-4">Judul tugas</td>
                        <td className="py-3.5 px-4">Browser perangkatmu</td>
                        <td className="py-3.5 pl-4 pr-4 text-ink-2">
                          Ya, saat memakai “Atur jadwal otomatis” atau
                          sinkronisasi akun
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3.5 pr-4 pl-4">
                          Catatan harian (maks 280 karakter)
                        </td>
                        <td className="py-3.5 px-4">Browser perangkatmu</td>
                        <td className="py-3.5 pl-4 pr-4 text-ink-2">
                          Hanya jika kamu menyalakan sakelar di Pengaturan
                          (bawaan nonaktif)
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3.5 pr-4 pl-4">Log telemetri sistem</td>
                        <td className="py-3.5 px-4">Server</td>
                        <td className="py-3.5 pl-4 pr-4 text-ink-2">
                          Hanya angka jumlah, panjang teks, status, latensi, dan
                          hash IP satu arah (tanpa teks bebas)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <hr className="border-t border-border" />

            <section
              id="kontrol-hapus"
              className="scroll-mt-24 flex flex-col gap-3 max-w-[64ch]"
            >
              <h2 className="text-section-title text-ink">Kontrol hapus data</h2>
              <p className="text-[16px] lg:text-[17px] leading-[1.65] text-ink-2">
                Kamu bisa menghapus seluruh data lokal kapan saja di halaman{" "}
                <Link href="/settings" className="text-ink link-clean">
                  Pengaturan
                </Link>
                . Jika kamu memakai akun, fitur “Hapus semua data” akan
                menghapus daftar tugas, riwayat harian, profil, dan akunmu
                secara permanen dari basis data kami.
              </p>
            </section>

            <p className="text-[14px] text-ink-2 pt-4 border-t border-border">
              Terakhir diperbarui: 14 Desember 2026.
            </p>
          </article>
        </div>
      </div>
    </PageTransition>
  );
}
