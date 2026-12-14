import "server-only";
import { logAudit } from "@/lib/server/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Menghapus seluruh data cloud dan akun pengguna (FR-42, BACKEND.md 13).
 * Urutan: tasks -> daily_logs -> profiles -> auth.admin.deleteUser -> audit -> signOut.
 */
export async function deleteUserAndAllData(
  userId: string,
  ipHash: string,
): Promise<{ deleted: true }> {
  const admin = createAdminClient();

  const { data: deletedTasks, error: tasksErr } = await admin
    .from("tasks")
    .delete()
    .eq("user_id", userId)
    .select("id");
  if (tasksErr) throw new Error("DELETE_TASKS_FAILED");

  const { data: deletedLogs, error: logsErr } = await admin
    .from("daily_logs")
    .delete()
    .eq("user_id", userId)
    .select("id");
  if (logsErr) throw new Error("DELETE_DAILY_LOGS_FAILED");

  const { error: profileErr } = await admin
    .from("profiles")
    .delete()
    .eq("id", userId);
  if (profileErr) throw new Error("DELETE_PROFILE_FAILED");

  const { error: authDeleteErr } = await admin.auth.admin.deleteUser(userId);
  if (authDeleteErr) throw new Error("DELETE_AUTH_USER_FAILED");

  await logAudit({
    action: "user.delete",
    status: "OK",
    actor_id: null,
    ip_hash: ipHash,
    metadata: {
      tasks: deletedTasks?.length ?? 0,
      logs: deletedLogs?.length ?? 0,
    },
  });

  // Bersihkan cookie sesi pada browser.
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Akun sudah terhapus; kegagalan signOut tidak membatalkan penghapusan.
  }

  return { deleted: true };
}
