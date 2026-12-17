/**
 * Data faktor dasar ilmiah (FR-47, README 4.0).
 * Dipakai di /cara-kerja, tombol "Kenapa?" di simulator, dan bagian landing.
 * Sitasi wajib dicek ulang oleh tim sebelum dikumpulkan (catatan README 4.0).
 */
export interface FactorInfo {
  /** Anchor id di /cara-kerja (mis. "kafein" → /cara-kerja#kafein). */
  id: string;
  label: string;
  /** 1 kalimat: apa yang terjadi di tubuh. */
  finding: string;
  /** 1 kalimat: bagaimana CircaDay menghitungnya. */
  how: string;
  /** Sumber singkat (nama tahun). */
  source: string;
  /** Sumber lengkap (halaman /cara-kerja & pustaka). */
  sourceFull: string;
}

export const FACTOR_ORDER = [
  "kurang-tidur",
  "ritme",
  "kafein",
  "layar",
  "bising",
  "kelelahan",
  "tidur-siang",
] as const;

export type FactorId = (typeof FACTOR_ORDER)[number];

export const FACTORS: Record<FactorId, FactorInfo> = {
  "kurang-tidur": {
    id: "kurang-tidur",
    label: "Kurang tidur",
    finding:
      "Tekanan tidur menumpuk selama terjaga dan dibayar penuh saat tidur; kurang tidur menurunkan kinerja secara kumulatif.",
    how: "Baterai awal diturunkan 10 poin per jam kurang tidur, dan tidur mengisi ulang energi per jam.",
    source: "Borbély 1982; Van Dongen dkk. 2003",
    sourceFull:
      "Borbély, A. A. (1982). A two process model of sleep regulation. Human Neurobiology, 1(3), 195–204. · Van Dongen, H. P. A., Maislin, G., Mullington, J. M., & Dinges, D. F. (2003). The cumulative cost of additional wakefulness. Sleep, 26(2), 117–126.",
  },
  ritme: {
    id: "ritme",
    label: "Ritme tubuh",
    finding:
      "Energi turun alami di awal siang (post-lunch dip) dan makin malam; jam puncaknya berbeda antara tipe pagi, tengah, dan malam.",
    how: "Penurunan tambahan diberikan pada jendela siang dan malam, digeser sesuai tipe ritme yang kamu pilih.",
    source: "Monk 2005; Roenneberg dkk. 2003",
    sourceFull:
      "Monk, T. H. (2005). The post-lunch dip in performance. Clinics in Sports Medicine, 24(2), e15–e23. · Roenneberg, T., Wirz-Justice, A., & Merrow, M. (2003). Life between clocks. Journal of Biological Rhythms, 18(1), 80–90.",
  },
  kafein: {
    id: "kafein",
    label: "Kafein",
    finding:
      "Kafein menutup tekanan tidur sementara; paruhnya rata-rata sekitar 5 jam dan masih mengganggu tidur bila diminum 6 jam sebelum tidur.",
    how: "Setiap kopi menambah dorongan energi yang meluruh setengah tiap 5 jam (diubah sensitivitasmu), dan memangkas kesiapan tidur bila masih bersisa saat tidur.",
    source: "Institute of Medicine 2001; Drake dkk. 2013",
    sourceFull:
      "Institute of Medicine (2001). Caffeine for the sustainment of mental task performance. National Academies Press. · Drake, C., Roehrs, T., Shambroom, J., & Roth, T. (2013). Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed. Journal of Clinical Sleep Medicine, 9(11), 1191–1199.",
  },
  layar: {
    id: "layar",
    label: "Layar malam",
    finding:
      "Layar bercahaya di malam hari menunda kantuk dan menurunkan kewaspadaan keesokan paginya.",
    how: "Semakin lama durasi layar dan semakin telat HP off melewati jam tidurmu, semakin besar pengurasan per jam dan penalti saat tidur.",
    source: "Chang dkk. 2015",
    sourceFull:
      "Chang, A.-M., Aeschbach, D., Duffy, J. F., & Czeisler, C. A. (2015). Evening use of light-emitting eReaders negatively affects sleep. PNAS, 112(4), 1232–1237.",
  },
  bising: {
    id: "bising",
    label: "Bising",
    finding:
      "Bising di sekitarmu menurunkan kinerja kognitif selama kamu mencoba fokus.",
    how: "Hasil cek bising 5 detik memberi penalti fokus selama beberapa jam setelah pengukuran.",
    source: "Szalma & Hancock 2011",
    sourceFull:
      "Szalma, J. L., & Hancock, P. A. (2011). Noise effects on human performance: A meta-analytic synthesis. Psychological Bulletin, 137(4), 682–707.",
  },
  kelelahan: {
    id: "kelelahan",
    label: "Kelelahan",
    finding:
      "Mata yang lama terpejam (PERCLOS) adalah indikator kantuk yang mapan di riset keselamatan.",
    how: "Scan wajah 10 detik menghitung persentase kedipan dan menguap di perangkat, lalu menguras energi selama beberapa jam.",
    source: "Dinges & Grace 1998",
    sourceFull:
      "Dinges, D. F., & Grace, R. (1998). PERCLOS: A valid psychophysiological measure of alertness. Federal Highway Administration.",
  },
  "tidur-siang": {
    id: "tidur-siang",
    label: "Tidur siang & aktivitas ringan",
    finding:
      "Tidur siang singkat 10–20 menit memulihkan kewaspadaan dan mengurangi kelelahan tanpa rasa pusing saat bangun, sedangkan lebih dari 30 menit sering memicu kantuk sisa (sleep inertia). Jeda mikro dan bergerak ringan juga memberi dorongan kecil–sedang pada vigor.",
    how: "Tidur siang menambah 0,4 poin per menit (maksimal 12%), jalan kaki ringan menambah 3–5%, dan keduanya berbagi batas bonus harian (20%) bersama sesi pemulihan 30 detik.",
    source: "Brooks & Lack 2006; Albulescu dkk. 2022",
    sourceFull:
      "Brooks, A., & Lack, L. (2006). A brief afternoon nap following nocturnal sleep restriction: which nap duration is most recuperative? Sleep, 29(6), 831–840. · Albulescu, P., Macsinga, I., Rusu, A., Sulea, C., Bodnaru, A., & Tulbure, B. T. (2022). \"Give me a break!\" A systematic review and meta-analysis on the efficacy of micro-breaks for increasing well-being and performance. PLOS ONE, 17(8), e0272460.",
  },
};

/** Kalimat ringkas untuk popover "Kenapa?" (2 kalimat + sumber). */
export function whyPopoverText(factor: FactorId): {
  body: string;
  source: string;
} {
  const f = FACTORS[factor];
  return {
    body: `${f.finding} ${f.how}`,
    source: f.source,
  };
}

/** Daftar pustaka lengkap (teks biasa, format APA singkat) untuk /cara-kerja. */
export const BIBLIOGRAPHY: string[] = [
  "Albulescu, P., Macsinga, I., Rusu, A., Sulea, C., Bodnaru, A., & Tulbure, B. T. (2022). \"Give me a break!\" A systematic review and meta-analysis on the efficacy of micro-breaks for increasing well-being and performance. PLOS ONE, 17(8), e0272460.",
  "Borbély, A. A. (1982). A two process model of sleep regulation. Human Neurobiology, 1(3), 195–204.",
  "Brooks, A., & Lack, L. (2006). A brief afternoon nap following nocturnal sleep restriction: which nap duration is most recuperative? Sleep, 29(6), 831–840.",
  "Chang, A.-M., Aeschbach, D., Duffy, J. F., & Czeisler, C. A. (2015). Evening use of light-emitting eReaders negatively affects sleep, circadian timing, and next-morning alertness. PNAS, 112(4), 1232–1237.",
  "Drake, C., Roehrs, T., Shambroom, J., & Roth, T. (2013). Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed. Journal of Clinical Sleep Medicine, 9(11), 1191–1199.",
  "Dinges, D. F., & Grace, R. (1998). PERCLOS: A valid psychophysiological measure of alertness for behavioral state monitoring. Federal Highway Administration, FHWA-RD-98-057.",
  "Institute of Medicine (2001). Caffeine for the sustainment of mental task performance: Formulations for military operations. National Academies Press.",
  "Monk, T. H. (2005). The post-lunch dip in performance. Clinics in Sports Medicine, 24(2), e15–e23.",
  "Roenneberg, T., Wirz-Justice, A., & Merrow, M. (2003). Life between clocks: Daily temporal patterns of human chronotypes. Journal of Biological Rhythms, 18(1), 80–90.",
  "Szalma, J. L., & Hancock, P. A. (2011). Noise effects on human performance: A meta-analytic synthesis. Psychological Bulletin, 137(4), 682–707.",
  "Van Dongen, H. P. A., Maislin, G., Mullington, J. M., & Dinges, D. F. (2003). The cumulative cost of additional wakefulness: Dose-response effects on neurobehavioral functions and sleep physiology. Sleep, 26(2), 117–126.",
  "Zaccaro, A., Piarulli, A., Laurino, M., Garbella, E., Menicucci, D., Neri, B., & Gemignani, A. (2018). How breath-control can change your life. Frontiers in Human Neuroscience, 12, 353.",
];
