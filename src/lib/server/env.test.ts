import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getServerEnv, hasGeminiConfig, resetServerEnvCache } from "./env";

const VALID_BASE_ENV = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-test",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-secret-test",
  IP_HASH_SALT: "salt-rahasia-test",
};

const ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "IP_HASH_SALT",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "DEMO_JUDGE_EMAIL",
  "DEMO_JUDGE_PASSWORD",
] as const;

describe("getServerEnv()", () => {
  const originalEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    resetServerEnvCache();
    for (const key of ENV_KEYS) {
      originalEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    resetServerEnvCache();
    for (const key of ENV_KEYS) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
  });

  it("lolos ketika GEMINI_API_KEY dan variabel opsional lainnya kosong", () => {
    Object.assign(process.env, VALID_BASE_ENV, {
      GEMINI_API_KEY: "",
      GEMINI_MODEL: "   ",
    });

    const env = getServerEnv();
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe(VALID_BASE_ENV.NEXT_PUBLIC_SUPABASE_URL);
    expect(env.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe(VALID_BASE_ENV.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    expect(env.SUPABASE_SERVICE_ROLE_KEY).toBe(VALID_BASE_ENV.SUPABASE_SERVICE_ROLE_KEY);
    expect(env.IP_HASH_SALT).toBe(VALID_BASE_ENV.IP_HASH_SALT);
    expect(env.GEMINI_API_KEY).toBeUndefined();
    expect(env.GEMINI_MODEL).toBeUndefined();
    expect(env.DEMO_JUDGE_EMAIL).toBeUndefined();
    expect(env.DEMO_JUDGE_PASSWORD).toBeUndefined();
    expect(hasGeminiConfig(env)).toBe(false);
  });

  it("membaca dan memangkas spasi pada semua variabel opsional bila diisi", () => {
    Object.assign(process.env, VALID_BASE_ENV, {
      GEMINI_API_KEY: "  gemini-key-123  ",
      GEMINI_MODEL: " gemini-2.5-flash ",
      DEMO_JUDGE_EMAIL: " juri@circaday.id ",
      DEMO_JUDGE_PASSWORD: " demo-pass ",
    });

    const env = getServerEnv();
    expect(env.GEMINI_API_KEY).toBe("gemini-key-123");
    expect(env.GEMINI_MODEL).toBe("gemini-2.5-flash");
    expect(env.DEMO_JUDGE_EMAIL).toBe("juri@circaday.id");
    expect(env.DEMO_JUDGE_PASSWORD).toBe("demo-pass");
    expect(hasGeminiConfig(env)).toBe(true);
  });

  it("meng-cache hasil setelah panggilan pertama sampai resetServerEnvCache()", () => {
    Object.assign(process.env, VALID_BASE_ENV);
    const first = getServerEnv();

    process.env.IP_HASH_SALT = "salt-berubah";
    const second = getServerEnv();
    expect(second).toBe(first);
    expect(second.IP_HASH_SALT).toBe("salt-rahasia-test");

    resetServerEnvCache();
    const third = getServerEnv();
    expect(third.IP_HASH_SALT).toBe("salt-berubah");
  });

  it("melempar error jelas jika variabel wajib kosong atau URL tidak valid", () => {
    Object.assign(process.env, {
      NEXT_PUBLIC_SUPABASE_URL: "bukan-url",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      SUPABASE_SERVICE_ROLE_KEY: "rahasia-jangan-bocor",
    });

    let err: Error | undefined;
    try {
      getServerEnv();
    } catch (e) {
      err = e as Error;
    }

    expect(err).toBeDefined();
    expect(err?.message).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(err?.message).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY");
    expect(err?.message).toContain("IP_HASH_SALT");
    expect(err?.message).not.toContain("rahasia-jangan-bocor");
  });
});
