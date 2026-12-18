"""Mesin Baterai Energi 24 Jam - implementasi acuan (reference) PRD v2.1.

Sumber kebenaran untuk fixture unit test engine.ts. Setiap perubahan rumus
dilakukan di sini dulu, lalu fixture di-generate ulang (python3 engine.py --fixture).
"""
import json
import math
import sys

DEFAULTS = dict(
    k_tidur=10.0, E0_min=25.0,
    B_dasar=2.5, P_sirk=1.5, P_larut=1.5,
    dip_start=13, dip_len=3, late_start=22, late_len=6,
    w_layar=1.0, I_layar={"rendah": 0.5, "sedang": 1.0, "tinggi": 1.5},
    w_tugas={"light": 1.5, "medium": 3.0, "heavy": 5.0},
    P_bising={"Tenang": 0.0, "Sedang": 0.5, "Bising": 1.5}, dur_bising=3,
    w_lelah=0.02, dur_lelah=4,
    H=5.0, s_k={"rendah": 0.8, "normal": 1.0, "tinggi": 1.4},
    w_kafein=0.02, cap_kafein=4.0, rasio_kafein=0.6,
    R_nap=0.4, R_nap_max=12.0, R_harian_max=20.0,
    R_tidur=12.5, q_min_kafein=300.0, q_max_turun=0.6,
    w_kt=0.3, P_layar_30=10.0, P_layar_0=20.0,
    m_mental={"baik": 1.0, "biasa": 1.05, "tertekan": 1.2},
    shift={"morning": -1, "normal": 0, "night": 2},
    zona_puncak=70.0, zona_stabil=40.0, zona_rendah=25.0,
    kafein_aman_tidur=50.0, kafein_acuan_cutoff=100.0,
    caffeine_min_lead_h=8.0,
)


def clamp(x, lo, hi):
    return max(lo, min(hi, x))


def rel(clock, wake):
    """Jam dinding (boleh pecahan) -> jam relatif sejak bangun, rentang [0, 24)."""
    return (clock - wake) % 24


def in_window(c, start, length):
    """Apakah jam dinding c berada di jendela [start, start+length) dengan wrap 24 jam."""
    return ((c - start) % 24) < length


def caffeine_at(h, entries, H_ef):
    """entries: list (h_i, mg) dalam jam relatif."""
    c = 0.0
    for hi, mg in entries:
        d = h - hi
        if d < 0:
            continue
        a = 0.5 if d < 1 else 1.0
        c += mg * a * 0.5 ** (d / H_ef)
    return c


def t_cut(bed_clock, H_ef, mg, K=DEFAULTS):
    """Jam terakhir minum `mg` kafein: paling lambat min(hasil waktu paruh, bedTime - caffeine_min_lead_h)."""
    if mg <= K["kafein_aman_tidur"]:
        return bed_clock % 24
    half_life_lead = H_ef * max(0.0, math.log2(mg / K["kafein_aman_tidur"]))
    lead = max(half_life_lead, K["caffeine_min_lead_h"])
    return (bed_clock - lead) % 24


def zona(e, K=DEFAULTS):
    if e >= K["zona_puncak"]:
        return "Puncak"
    if e >= K["zona_stabil"]:
        return "Stabil"
    if e >= K["zona_rendah"]:
        return "Rendah"
    return "Kritis"


def place_tasks(tasks, A):
    """Kembalikan list (h, load). Tugas tanpa jam / di luar fase terjaga ditempatkan
    berurutan mulai h=1 pada jam yang belum berisi tugas; jika habis, mulai lagi dari h=1.
    Beberapa tugas di jam yang sama tetap dijumlahkan bobotnya."""
    A_int = int(math.ceil(A))
    fixed, floating = [], []
    for t in tasks:
        h = t.get("h")
        if h is not None and 0 <= h < A_int:
            fixed.append((h, t["load"]))
        else:
            floating.append(t["load"])
    used = {h for h, _ in fixed}
    free = [h for h in range(1, A_int) if h not in used] or list(range(1, max(2, A_int)))
    placed = list(fixed)
    for i, load in enumerate(floating):
        placed.append((free[i % len(free)], load))
    return placed


def simulate(inp, K=DEFAULTS):
    W = inp["wake"]
    A = rel(inp["bed"], W) or 24.0
    H_ef = K["H"] * K["s_k"][inp.get("sens", "normal")]
    s = K["shift"][inp.get("chrono", "normal")]
    m = K["m_mental"][inp.get("mental", "biasa")]
    D_target = inp.get("target_sleep", 8.0)
    E0 = clamp(100 - K["k_tidur"] * max(0.0, D_target - inp["sleep"]), K["E0_min"], 100)

    caf = [(rel(c, W), mg) for c, mg in inp["caffeine"]]

    # Layar: jam lepas layar relatif; setelah target tidur => dipotong di A, penalti maksimal.
    scr = rel(inp["screen_off"], W) or 24.0
    A_layar = min(scr, A)
    off_min = max(0.0, A - scr) * 60
    S = inp["screen_hours"]
    b_layar = K["w_layar"] * K["I_layar"][inp["screen_int"]] * S / A_layar if A_layar > 0 else 0.0

    A_int = int(math.ceil(A))
    task_w = [0.0] * 24
    for h, load in place_tasks([{"h": None if t[0] is None else int(rel(t[0], W)), "load": t[1]}
                                for t in inp["tasks"]], A):
        task_w[h] += K["w_tugas"][load]

    rec_h = [0.0] * 24
    for c, v in inp.get("recovery", []):
        rec_h[int(rel(c, W))] += v

    nz = inp.get("noise")
    ft = inp.get("fatigue")
    E = [E0]
    rows = []
    used_rec = 0.0
    for h in range(24):
        c = (W + h) % 24
        C = caffeine_at(h, caf, H_ef)
        if h < A_int:
            frac = min(1.0, A - h)  # jam terakhir fase terjaga bisa pecahan
            base = K["B_dasar"]
            if in_window(c, K["dip_start"] + s, K["dip_len"]):
                base += K["P_sirk"]
            if in_window(c, K["late_start"] + s, K["late_len"]):
                base += K["P_larut"]
            f = {"dasar": m * base}
            f["tugas"] = task_w[h]
            f["bising"] = 0.0
            if nz:
                hn = int(rel(nz[0], W))
                if hn <= h < hn + K["dur_bising"]:
                    f["bising"] = K["P_bising"][nz[1]]
            f["lelah"] = 0.0
            if ft:
                hf = int(rel(ft[0], W))
                if hf <= h < hf + K["dur_lelah"]:
                    f["lelah"] = K["w_lelah"] * ft[1]
            f = {k: v * frac for k, v in f.items()}
            f["layar"] = b_layar * clamp(A_layar - h, 0.0, 1.0)
            d = f["dasar"] + f["layar"] + f["tugas"] + f["bising"] + f["lelah"]
            bk = min(K["cap_kafein"], K["w_kafein"] * C, K["rasio_kafein"] * d)
            r = min(rec_h[h], K["R_harian_max"] - used_rec)
            used_rec += r
            nxt = clamp(E[-1] - d + bk + r, 0, 100)
            rows.append(dict(clock=c, E=E[-1], drain=d, boost=bk + r, kafein=C,
                             faktor=f, phase="awake"))
        else:
            q = 1 - min(K["q_max_turun"], C / K["q_min_kafein"])
            nxt = clamp(E[-1] + K["R_tidur"] * q, 0, 100)
            rows.append(dict(clock=c, E=E[-1], drain=0.0, boost=K["R_tidur"] * q, kafein=C,
                             faktor={}, phase="sleep"))
        E.append(nxt)

    C_bed = caffeine_at(A, caf, H_ef)
    if off_min >= 60:
        P_l = 0.0
    elif off_min >= 30:
        P_l = K["P_layar_30"]
    else:
        P_l = K["P_layar_0"]
    S_t = clamp(100 - K["w_kt"] * C_bed - P_l, 0, 100)
    awake_E = E[:A_int + 1]
    return dict(E=E, rows=rows, A=A, E0=E0, E_bed=E[A_int], C_bed=C_bed, S_tidur=S_t, P_layar=P_l,
                t_cut=t_cut(inp["bed"], H_ef, K["kafein_acuan_cutoff"], K),
                avg=sum(awake_E) / len(awake_E))


BASE = dict(
    wake=7, bed=24, sleep=5, target_sleep=8, chrono="normal", sens="normal", mental="biasa",
    screen_hours=10, screen_int="tinggi", screen_off=23.5,
    caffeine=[(8, 150), (16, 150)],
    tasks=[(9, "heavy"), (10, "medium"), (11, "light"), (13, "heavy"), (15, "medium"), (19, "light")],
    noise=(13, "Bising"), fatigue=(8, 64),
)
WHATIF = dict(BASE, caffeine=[(8, 150), (13, 150)], screen_off=22,
              screen_hours=10 * (15 / 16.5), recovery=[(14, 8.0)])
IDEAL = dict(wake=6, bed=22, sleep=8, target_sleep=8, mental="baik", screen_hours=6, screen_int="sedang",
             screen_off=21, caffeine=[(9, 100)],
             tasks=[(8, "heavy"), (10, "medium"), (14, "light"), (16, "medium")],
             recovery=[(15, 12.0)])
PADAT = dict(wake=6, bed=23, sleep=6.5, target_sleep=8, mental="tertekan", screen_hours=11, screen_int="tinggi",
             screen_off=22.75, caffeine=[(7, 100), (11, 80), (15, 100)],
             tasks=[(8, "heavy"), (9, "heavy"), (10, "medium"), (13, "heavy"), (14, "medium"),
                    (16, "medium"), (19, "light")],
             noise=(10, "Sedang"), fatigue=(13, 55), recovery=[(12, 10.0)])

# Kasus tepi untuk unit test
EDGE = {
    # lepas layar setelah target tidur => penalti maksimal, bukan 0
    "layar_setelah_tidur": dict(BASE, bed=23, screen_off=23.5),
    # teh 30 mg => t_cut tidak boleh melewati jam tidur
    "kafein_ringan": dict(IDEAL, caffeine=[(20, 30)]),
    # dua tugas & dua sesi pemulihan di jam yang sama dijumlahkan; tugas tanpa jam ditempatkan otomatis
    "jam_bentrok_dan_tanpa_jam": dict(IDEAL, tasks=[(8, "heavy"), (8, "light"), (None, "medium"),
                                                    (None, "light"), (3, "heavy")],
                                      recovery=[(15, 12.0), (15, 12.0), (16, 15.0), (17, 15.0)]),
    # target tidur profil 7 jam (bukan 8) => E0 berbeda; chronotype night & sensitivitas tinggi
    "profil_personal": dict(BASE, target_sleep=7, chrono="night", sens="tinggi"),
}

PRESETS = {"begadang": BASE, "whatif_begadang": WHATIF, "ideal": IDEAL, "padat": PADAT, **EDGE}


def to_ts_input(inp):
    """Bentuk input untuk engine.ts (camelCase)."""
    out = {
        "wakeHour": inp["wake"], "bedTime": inp["bed"] % 24 if inp["bed"] != 24 else 0,
        "sleepHours": inp["sleep"], "targetSleepHours": inp.get("target_sleep", 8),
        "chronotype": inp.get("chrono", "normal"), "caffeineSensitivity": inp.get("sens", "normal"),
        "mentalState": inp.get("mental", "biasa"),
        "screenHours": inp["screen_hours"], "screenIntensity": inp["screen_int"],
        "screenOffTime": inp["screen_off"] % 24,
        "caffeine": [{"time": c, "mg": mg} for c, mg in inp["caffeine"]],
        "tasks": [{"hour": h, "load": l} for h, l in inp["tasks"]],
        "recovery": [{"time": c, "boost": v} for c, v in inp.get("recovery", [])],
        "noise": None if not inp.get("noise") else {"time": inp["noise"][0], "category": inp["noise"][1]},
        "fatigue": None if not inp.get("fatigue") else {"time": inp["fatigue"][0], "score": inp["fatigue"][1]},
    }
    return out


def fixture():
    out = {}
    for name, inp in PRESETS.items():
        r = simulate(inp)
        out[name] = {
            "input": to_ts_input(inp),
            "expected": {
                "E": r["E"], "E0": r["E0"], "awakeHours": r["A"], "energyAtBed": r["E_bed"],
                "caffeineAtBed": r["C_bed"], "sleepReadiness": r["S_tidur"], "screenPenalty": r["P_layar"],
                "caffeineCutoff": r["t_cut"], "avgEnergy": r["avg"],
                "drain": [x["drain"] for x in r["rows"]], "boost": [x["boost"] for x in r["rows"]],
                "caffeineLevel": [x["kafein"] for x in r["rows"]],
            },
        }
    return out


if __name__ == "__main__":
    if "--fixture" in sys.argv:
        print(json.dumps(fixture(), indent=1))
    else:
        for name, inp in PRESETS.items():
            r = simulate(inp)
            print(f"{name:28s} E0={r['E0']:5.1f} A={r['A']:5.2f} bed={r['E_bed']:5.1f} "
                  f"S={r['S_tidur']:5.1f} Pl={r['P_layar']:4.1f} Cbed={r['C_bed']:5.1f} "
                  f"tcut={r['t_cut']:5.2f} avg={r['avg']:5.1f}")
