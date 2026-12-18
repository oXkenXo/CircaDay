"""Menyusun supabase/schema.sql dari template + fixture + konstanta acuan."""
import json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import engine_reference as eng

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tpl = open(os.path.join(root, "supabase/schema.template.sql")).read()
sc = [
    ("begadang-ngopi-sore", "Begadang & Ngopi Sore", "Tidur 5 jam, dua kopi, layar 10 jam, tugas berat", eng.BASE, 1),
    ("hari-kerja-padat", "Hari Kerja Padat", "Rapat beruntun, tiga kali kafein, ruangan cukup bising", eng.PADAT, 2),
    ("ritme-ideal", "Ritme Ideal", "Tidur 8 jam, satu kopi pagi, layar dilepas sejam sebelum tidur", eng.IDEAL, 3),
]
rows = []
for slug, name, desc, inp, order in sc:
    payload = json.dumps(eng.to_ts_input(inp), separators=(",", ":"))
    rows.append(f"  ('{slug}', '{name}', '{desc}', $j${payload}$j$::jsonb, {order})")
seed_sc = ("insert into public.cms_scenarios (slug, name, description, payload, sort_order) values\n"
           + ",\n".join(rows) + "\non conflict (slug) do nothing;")
cfg = [
    ("engine_constants", json.dumps(eng.DEFAULTS, separators=(",", ":")), "Konstanta mesin energi (PRD Tabel 7)"),
    ("ai_rate_limit_per_min", "10", "Maks. permintaan AI per menit per IP"),
    ("ai_daily_cap", "500", "Batas panggilan AI global per hari"),
    ("ai_timeout_ms", "12000", "Batas waktu panggilan Gemini sebelum fallback"),
]
seed_cfg = ("insert into public.app_config (key, value, description) values\n"
            + ",\n".join(f"  ('{k}', $j${v}$j$::jsonb, '{d}')" for k, v, d in cfg)
            + "\non conflict (key) do nothing;")
out = tpl.replace("-- @@SEED_SCENARIOS@@", seed_sc).replace("-- @@SEED_CONFIG@@", seed_cfg)
open(os.path.join(root, "supabase/schema.sql"), "w").write(out)
print("schema.sql", len(out))
