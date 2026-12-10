import * as z from "zod";

export const PhoneDiagnostics = z.strictObject({
  model: z.string().min(1).max(128),
  manufacturer: z.string().min(1).max(128),
  androidVersion: z.string().min(1).max(64),
  batteryPercent: z.number().int().min(0).max(100).nullable(),
  bluetoothSupported: z.boolean(),
  bleSupported: z.boolean(),
  sdk: z.number().int().min(1).max(200),
  uptimeSeconds: z.number().int().min(0).max(315360000),
  appVersion: z.string().min(1).max(64).nullable(),
});

export const PhoneBluetoothStatus = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("ok"),
    bluetoothSupported: z.boolean(),
    bleSupported: z.boolean(),
    bluetoothEnabled: z.boolean(),
  }),
  z.strictObject({ status: z.literal("permission_required") }),
  z.strictObject({
    status: z.literal("unavailable"),
    bluetoothSupported: z.boolean().optional(),
    bleSupported: z.boolean().optional(),
  }),
]);

export type PhoneBluetoothStatusData = z.infer<typeof PhoneBluetoothStatus>;

/** Normalize local native responses before they are displayed or explicitly exported. */
const PhoneDiagnosticResult = z.discriminatedUnion("status", [
  PhoneDiagnostics.extend({ status: z.literal("ok") }),
  z.strictObject({ status: z.literal("unavailable") }),
]);

export type PhoneDiagnosticResultData = z.infer<typeof PhoneDiagnosticResult>;

export function normalizePhoneDiagnostics(raw: unknown): PhoneDiagnosticResultData {
  const normalized = PhoneDiagnosticResult.safeParse(raw);
  if (normalized.success) return normalized.data;
  const parsed = PhoneDiagnostics.safeParse(raw);
  return parsed.success ? { status: "ok", ...parsed.data } : { status: "unavailable" };
}

export function normalizePhoneBluetoothStatus(raw: unknown): PhoneBluetoothStatusData {
  const parsed = PhoneBluetoothStatus.safeParse(raw);
  return parsed.success ? parsed.data : { status: "unavailable" };
}
