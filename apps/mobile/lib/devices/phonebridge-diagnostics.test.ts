import { describe, expect, it } from "vitest";
import {
  normalizePhoneBluetoothStatus,
  normalizePhoneDiagnostics,
  PhoneBluetoothStatus,
  PhoneDiagnostics,
} from "./phonebridge-diagnostics";

const snapshot = {
  model: "SM-N981U1",
  manufacturer: "samsung",
  androidVersion: "13",
  batteryPercent: 94,
  bluetoothSupported: true,
  bleSupported: true,
  sdk: 33,
  uptimeSeconds: 69291,
  appVersion: "1.0.25",
};
describe("PhoneBridge local diagnostic validation", () => {
  it("accepts the observed diagnostic shape and nullable values", () => {
    expect(PhoneDiagnostics.safeParse(snapshot).success).toBe(true);
    expect(
      PhoneDiagnostics.safeParse({ ...snapshot, batteryPercent: null, appVersion: null }).success,
    ).toBe(true);
  });
  it("rejects unexpected identifiers and invalid battery values", () => {
    expect(PhoneDiagnostics.safeParse({ ...snapshot, serial: "unexpected" }).success).toBe(false);
    expect(PhoneDiagnostics.safeParse({ ...snapshot, batteryPercent: 101 }).success).toBe(false);
  });
  it("validates Bluetooth status and denial variants", () => {
    for (const status of [
      { status: "ok", bluetoothSupported: true, bleSupported: true, bluetoothEnabled: true },
      { status: "permission_required" },
      { status: "unavailable" },
      { status: "unavailable", bluetoothSupported: false, bleSupported: false },
    ]) {
      expect(PhoneBluetoothStatus.safeParse(status).success).toBe(true);
    }
    expect(
      PhoneBluetoothStatus.safeParse({
        status: "ok",
        bluetoothSupported: true,
        bleSupported: true,
        bluetoothEnabled: true,
        address: "unexpected",
      }).success,
    ).toBe(false);
  });
});

describe("PhoneBridge result normalization", () => {
  it("normalizes valid snapshots and nullable fields", () => {
    const raw = { ...snapshot, batteryPercent: null, appVersion: null };
    expect(normalizePhoneDiagnostics(raw)).toEqual({ status: "ok", ...raw });
  });

  it("preserves normalized results on repeated validation", () => {
    const result = normalizePhoneDiagnostics(snapshot);
    expect(normalizePhoneDiagnostics(result)).toEqual(result);
    expect(normalizePhoneDiagnostics({ status: "unavailable" })).toEqual({
      status: "unavailable",
    });
    expect(normalizePhoneDiagnostics({ ...result, serial: "unexpected" })).toEqual({
      status: "unavailable",
    });
  });

  it("fails closed for unavailable or malformed diagnostic responses", () => {
    for (const raw of [
      null,
      { status: "unavailable" },
      { ...snapshot, serial: "unexpected" },
      { ...snapshot, batteryPercent: 101 },
    ]) {
      expect(normalizePhoneDiagnostics(raw)).toEqual({ status: "unavailable" });
    }
  });

  it("preserves valid Bluetooth denial and availability states", () => {
    for (const raw of [
      { status: "permission_required" },
      { status: "unavailable" },
      { status: "unavailable", bluetoothSupported: false, bleSupported: false },
      { status: "ok", bluetoothSupported: true, bleSupported: true, bluetoothEnabled: false },
    ]) {
      expect(normalizePhoneBluetoothStatus(raw)).toEqual(raw);
    }
  });

  it("rejects malformed Bluetooth responses without exporting extra fields", () => {
    expect(normalizePhoneBluetoothStatus(null)).toEqual({ status: "unavailable" });
    expect(
      normalizePhoneBluetoothStatus({
        status: "ok",
        bluetoothSupported: true,
        bleSupported: true,
        bluetoothEnabled: true,
        address: "unexpected",
      }),
    ).toEqual({ status: "unavailable" });
  });
});
