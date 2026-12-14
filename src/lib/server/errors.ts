import "server-only";
import type { ZodError } from "zod";
import { logError } from "@/lib/server/log";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "READ_ONLY"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "INTERNAL";

export interface ValidationIssue {
  path: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: ValidationIssue[];
  readonly headers?: Record<string, string>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    opts?: { details?: ValidationIssue[]; headers?: Record<string, string> },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = opts?.details;
    this.headers = opts?.headers;
  }
}

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  opts?: { details?: ValidationIssue[]; headers?: Record<string, string> },
): Response {
  const body: {
    error: { code: ApiErrorCode; message: string; details?: ValidationIssue[] };
  } = {
    error: {
      code,
      message,
      ...(opts?.details && opts.details.length > 0 ? { details: opts.details } : {}),
    },
  };

  return Response.json(body, {
    status,
    headers: opts?.headers,
  });
}

export function validationErrorFromZod(error: ZodError): ApiError {
  const details: ValidationIssue[] = error.issues.map((issue) => ({
    path: issue.path.map(String).join("."),
    message: issue.message,
  }));

  return new ApiError(400, "VALIDATION_ERROR", "Data masukan tidak valid.", {
    details,
  });
}

export const MAX_JSON_BODY_BYTES = 100 * 1024; // 100 KB (BACKEND.md 14)

export async function readJsonBody(
  req: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<unknown> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Ukuran payload melebihi batas maksimum 100 KB.",
      );
    }
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    throw new ApiError(400, "VALIDATION_ERROR", "Body permintaan tidak dapat dibaca.");
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Ukuran payload melebihi batas maksimum 100 KB.",
    );
  }

  if (rawText.trim().length === 0) {
    throw new ApiError(400, "VALIDATION_ERROR", "Body JSON tidak boleh kosong.");
  }

  try {
    return JSON.parse(rawText);
  } catch {
    throw new ApiError(400, "VALIDATION_ERROR", "Format JSON tidak valid.");
  }
}

export async function handleApiError(
  err: unknown,
  context?: { action: string; actorId?: string | null; ipHash?: string | null },
): Promise<Response> {
  if (err instanceof ApiError) {
    return apiError(err.status, err.code, err.message, {
      details: err.details,
      headers: err.headers,
    });
  }

  if (context?.action) {
    await logError({
      action: context.action,
      actor_id: context.actorId ?? null,
      ip_hash: context.ipHash ?? null,
      metadata: {
        error_name: err instanceof Error ? err.name : "UnknownError",
      },
    });
  }

  return apiError(
    500,
    "INTERNAL",
    "Terjadi kesalahan pada server. Silakan coba lagi nanti.",
  );
}
