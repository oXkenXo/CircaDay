import {
  DEFAULT_ENERGY_TIPS,
  type EnergyTipTemplate,
} from "@/lib/ai/fallback/insight";
import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type EngineInput,
} from "@/lib/engine/engine";

export interface CmsRecoveryStep {
  text: string;
  check: {
    type:
      | "yaw"
      | "pitch"
      | "blendshape"
      | "mic_exhale"
      | "timer"
      | "arms_up"
      | "side_bend"
      | "shoulder_shrug_reps";
    min_deg?: number;
    max_deg?: number;
    name?: string;
    min?: number;
    min_db_above_baseline?: number;
    dir?: "left" | "right";
    count?: number;
    margin?: number;
  };
  hold_sec: number;
}

export interface CmsRecoveryProtocol {
  id: string;
  title: string;
  category: "neck" | "eye" | "breathing";
  sensor_type: "camera" | "camera_pose" | "mic" | "timer";
  duration_sec: number;
  energy_boost: number;
  steps: CmsRecoveryStep[];
  is_active: boolean;
  sort_order: number;
}

export interface CmsCaffeinePreset {
  id: string;
  name: string;
  caffeine_mg: number;
  icon_name: string;
  is_active: boolean;
  sort_order: number;
}

export interface CmsScenario {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  payload: EngineInput;
  is_active: boolean;
  sort_order: number;
}

export interface PublicCmsState {
  recoveryProtocols: CmsRecoveryProtocol[];
  caffeinePresets: CmsCaffeinePreset[];
  scenarios: CmsScenario[];
  energyTips: EnergyTipTemplate[];
  engineConstants: Partial<EngineConstants>;
  updatedAt: string;
}

/** Salinan lokal seed cms_caffeine_presets (supabase/schema.sql) untuk mode luring. */
export const DEFAULT_CAFFEINE_PRESETS: CmsCaffeinePreset[] = [
  { id: "caf-1", name: "Kopi hitam (1 cangkir)", caffeine_mg: 95, icon_name: "coffee", is_active: true, sort_order: 1 },
  { id: "caf-2", name: "Espresso (1 shot)", caffeine_mg: 63, icon_name: "coffee", is_active: true, sort_order: 2 },
  { id: "caf-3", name: "Es kopi susu (gelas sedang)", caffeine_mg: 150, icon_name: "cup-soda", is_active: true, sort_order: 3 },
  { id: "caf-4", name: "Teh hitam (1 cangkir)", caffeine_mg: 47, icon_name: "leaf", is_active: true, sort_order: 4 },
  { id: "caf-5", name: "Teh hijau (1 cangkir)", caffeine_mg: 28, icon_name: "leaf", is_active: true, sort_order: 5 },
  { id: "caf-6", name: "Minuman energi (250 ml)", caffeine_mg: 80, icon_name: "zap", is_active: true, sort_order: 6 },
];

/** Salinan lokal seed cms_recovery_protocols (supabase/schema.sql). */
export const DEFAULT_RECOVERY_PROTOCOLS: CmsRecoveryProtocol[] = [
  {
    id: "rec-1",
    title: "Peregangan leher",
    category: "neck",
    sensor_type: "camera",
    duration_sec: 30,
    energy_boost: 2,
    is_active: true,
    sort_order: 1,
    steps: [
      { text: "Tengokkan kepala perlahan ke kanan", check: { type: "yaw", min_deg: 20 }, hold_sec: 3 },
      { text: "Tengokkan kepala perlahan ke kiri", check: { type: "yaw", max_deg: -20 }, hold_sec: 3 },
      { text: "Tundukkan kepala, dagu ke dada", check: { type: "pitch", min_deg: 20 }, hold_sec: 3 },
      { text: "Kembali tegak dan tarik napas", check: { type: "timer" }, hold_sec: 5 },
    ],
  },
  {
    id: "rec-2",
    title: "Senam mata 20-20-20",
    category: "eye",
    sensor_type: "camera",
    duration_sec: 30,
    energy_boost: 2,
    is_active: true,
    sort_order: 2,
    steps: [
      { text: "Lirik ke kiri tanpa menggerakkan kepala", check: { type: "blendshape", name: "eyeLookOut", min: 0.38 }, hold_sec: 2 },
      { text: "Lirik ke kanan tanpa menggerakkan kepala", check: { type: "blendshape", name: "eyeLookIn", min: 0.38 }, hold_sec: 2 },
      { text: "Lirik ke atas", check: { type: "blendshape", name: "eyeLookUp", min: 0.22 }, hold_sec: 2 },
      { text: "Pejamkan mata dengan rileks", check: { type: "blendshape", name: "eyeBlink", min: 0.55 }, hold_sec: 5 },
      { text: "Pandang benda sejauh 6 meter", check: { type: "timer" }, hold_sec: 10 },
    ],
  },
  {
    id: "rec-3",
    title: "Napas kotak 4-4-4-4",
    category: "breathing",
    sensor_type: "mic",
    duration_sec: 32,
    energy_boost: 3,
    is_active: true,
    sort_order: 3,
    steps: [
      { text: "Tarik napas lewat hidung", check: { type: "timer" }, hold_sec: 4 },
      { text: "Tahan", check: { type: "timer" }, hold_sec: 4 },
      { text: "Hembuskan ke arah mikrofon", check: { type: "mic_exhale", min_db_above_baseline: 10 }, hold_sec: 4 },
      { text: "Tahan", check: { type: "timer" }, hold_sec: 4 },
    ],
  },
  {
    id: "rec-4",
    title: "Regangkan badan",
    category: "neck",
    sensor_type: "camera_pose",
    duration_sec: 30,
    energy_boost: 3,
    is_active: true,
    sort_order: 4,
    steps: [
      { text: "Rentangkan kedua tangan ke atas", check: { type: "arms_up" }, hold_sec: 5 },
      { text: "Condongkan badan ke kanan", check: { type: "side_bend", dir: "right", min_deg: 15 }, hold_sec: 3 },
      { text: "Condongkan badan ke kiri", check: { type: "side_bend", dir: "left", min_deg: 15 }, hold_sec: 3 },
      { text: "Angkat bahu ke telinga, 5 kali", check: { type: "shoulder_shrug_reps", count: 5 }, hold_sec: 14 },
      { text: "Tarik napas dalam, turunkan tangan", check: { type: "timer" }, hold_sec: 5 },
    ],
  },
];

/** Salinan lokal seed cms_scenarios (supabase/schema.sql, cocok Tabel 8 PRD). */
export const DEFAULT_SCENARIOS: CmsScenario[] = [
  {
    id: "sc-1",
    slug: "begadang-ngopi-sore",
    name: "Begadang & Ngopi Sore",
    description: "Tidur 5 jam, dua kopi, layar 10 jam, tugas berat",
    is_active: true,
    sort_order: 1,
    payload: {
      wakeHour: 7,
      bedTime: 0,
      sleepHours: 5,
      targetSleepHours: 8,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      mentalState: "biasa",
      screenHours: 10,
      screenIntensity: "tinggi",
      screenOffTime: 23.5,
      caffeine: [
        { time: 8, mg: 150 },
        { time: 16, mg: 150 },
      ],
      tasks: [
        { hour: 9, load: "heavy" },
        { hour: 10, load: "medium" },
        { hour: 11, load: "light" },
        { hour: 13, load: "heavy" },
        { hour: 15, load: "medium" },
        { hour: 19, load: "light" },
      ],
      recovery: [],
      noise: { time: 13, category: "Bising" },
      fatigue: { time: 8, score: 64 },
    },
  },
  {
    id: "sc-2",
    slug: "hari-kerja-padat",
    name: "Hari Kerja Padat",
    description: "Rapat beruntun, tiga kali kafein, ruangan cukup bising",
    is_active: true,
    sort_order: 2,
    payload: {
      wakeHour: 6,
      bedTime: 23,
      sleepHours: 6.5,
      targetSleepHours: 8,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      mentalState: "tertekan",
      screenHours: 11,
      screenIntensity: "tinggi",
      screenOffTime: 22.75,
      caffeine: [
        { time: 7, mg: 100 },
        { time: 11, mg: 80 },
        { time: 15, mg: 100 },
      ],
      tasks: [
        { hour: 8, load: "heavy" },
        { hour: 9, load: "heavy" },
        { hour: 10, load: "medium" },
        { hour: 13, load: "heavy" },
        { hour: 14, load: "medium" },
        { hour: 16, load: "medium" },
        { hour: 19, load: "light" },
      ],
      recovery: [{ time: 12, boost: 10 }],
      noise: { time: 10, category: "Sedang" },
      fatigue: { time: 13, score: 55 },
    },
  },
  {
    id: "sc-3",
    slug: "ritme-ideal",
    name: "Ritme Ideal",
    description: "Tidur 8 jam, satu kopi pagi, layar dilepas sejam sebelum tidur",
    is_active: true,
    sort_order: 3,
    payload: {
      wakeHour: 6,
      bedTime: 22,
      sleepHours: 8,
      targetSleepHours: 8,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      mentalState: "baik",
      screenHours: 6,
      screenIntensity: "sedang",
      screenOffTime: 21,
      caffeine: [{ time: 9, mg: 100 }],
      tasks: [
        { hour: 8, load: "heavy" },
        { hour: 10, load: "medium" },
        { hour: 14, load: "light" },
        { hour: 16, load: "medium" },
      ],
      recovery: [{ time: 15, boost: 12 }],
      noise: null,
      fatigue: null,
    },
  },
];

export const DEFAULT_PUBLIC_CMS: PublicCmsState = {
  recoveryProtocols: DEFAULT_RECOVERY_PROTOCOLS,
  caffeinePresets: DEFAULT_CAFFEINE_PRESETS,
  scenarios: DEFAULT_SCENARIOS,
  energyTips: DEFAULT_ENERGY_TIPS,
  engineConstants: { ...DEFAULT_CONSTANTS },
  updatedAt: "2026-12-14T00:00:00.000Z",
};
