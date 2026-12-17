"use client";

import { Camera, Mic, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface PrivacyModalProps {
  sensor: "camera" | "mic";
  purpose: string;
  manualLabel?: string;
  onAllow: () => void;
  onUseManual: () => void;
}

/**
 * Langkah izin transparan sebelum memanggil getUserMedia (FR-10, README 5.4).
 * Dialog izin browser tidak pernah muncul sebelum pengguna menekan tombol Izinkan.
 */
export function PrivacyConsentView({
  sensor,
  purpose,
  manualLabel,
  onAllow,
  onUseManual,
}: PrivacyModalProps) {
  const isCam = sensor === "camera";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3">
        {isCam ? (
          <Camera className="w-5 h-5 text-ink shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Mic className="w-5 h-5 text-ink shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
        )}
        <p className="text-[16px] text-ink">{purpose}</p>
      </div>

      <ul className="flex flex-col gap-2.5 text-[15px] text-ink-2 border-t border-b border-border py-4">
        <li className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-ink shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
          <span>
            {isCam
              ? "Video diproses sepenuhnya di perangkatmu. Tidak ada foto atau rekaman yang dikirim ke server."
              : "Suara diukur langsung di perangkatmu. Tidak ada rekaman audio yang disimpan atau dikirim."}
          </span>
        </li>
        <li className="pl-7.5">
          {isCam
            ? "Kamera mati otomatis begitu sesi selesai, dibatalkan, atau halaman ditinggalkan."
            : "Mikrofon mati otomatis begitu sesi selesai, dibatalkan, atau halaman ditinggalkan."}
        </li>
        <li className="pl-7.5">
          Bukan alat medis. Hasilnya menjadi sinyal untuk refleksi, bukan ukuran klinis.
        </li>
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" onClick={onUseManual}>
          {manualLabel ?? (isCam ? "Pakai tanpa kamera" : "Pakai tanpa mikrofon")}
        </Button>
        <Button variant="primary" onClick={onAllow}>
          {isCam ? "Izinkan kamera" : "Izinkan mikrofon"}
        </Button>
      </div>
    </div>
  );
}
