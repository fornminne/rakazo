import { describe, expect, it } from "vitest";
import { PhoneBluetoothStatus, PhoneDiagnostics } from "./phonebridge-diagnostics";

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
