import { useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import { Button, ScrollView, Text, Platform, Share, PermissionsAndroid } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";
import { PhoneDiagnostics, PhoneBluetoothStatus } from "../lib/devices/phonebridge-diagnostics";

type Snapshot = Record<string, string | number | boolean | null>;
const bridge = Platform.OS === "android"
  ? requireOptionalNativeModule<{getDiagnostics(): Promise<Snapshot>; getBluetoothStatus(): Promise<Snapshot>}>("RakazoPhoneBridge")
  : null;

export default function PhoneBridgeScreen() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [bluetoothStatus, setBluetoothStatus] = useState<Snapshot | null>(null);
  const [report, setReport] = useState<{ name: string; size?: number; mimeType?: string } | null>(null);
  const [error, setError] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const record = (message: string) => setEvents(previous => [...previous, new Date().toISOString() + " " + message].slice(-50));
  const refresh = async () => {
    setError("");
    setSnapshot(null);
    if (!bridge) { setError("PhoneBridge requires a custom Android build."); return; }
    try {
      const parsed = PhoneDiagnostics.safeParse(await bridge.getDiagnostics());
      if (!parsed.success) { setError("Invalid diagnostic response."); record("Diagnostic validation failed"); return; }
      setSnapshot(parsed.data); record("Diagnostic snapshot collected");
    }
    catch { setError("Diagnostics unavailable."); record("Diagnostic collection failed"); }
  };
  const bluetooth = async () => {
    setError("");
    setBluetoothStatus(null);
    if (!bridge) { setError("PhoneBridge requires a custom Android build."); return; }
    try {
      if (Number(Platform.Version) >= 31) {
        const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
        record(result === PermissionsAndroid.RESULTS.GRANTED ? "Bluetooth permission granted" : "Bluetooth permission not granted");
      }
      const parsed = PhoneBluetoothStatus.safeParse(await bridge.getBluetoothStatus());
      if (!parsed.success) { setError("Invalid Bluetooth response."); record("Bluetooth validation failed"); return; }
      setBluetoothStatus(parsed.data);
      record("Bluetooth status checked: " + parsed.data.status);
    } catch { setError("Bluetooth permission request failed."); record("Permission request failed"); }
  };
  const chooseReport = async () => {
    setError("");
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ["text/plain", "application/zip", "application/json"], copyToCacheDirectory: false, multiple: false });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) return;
      setReport({ name: asset.name, size: asset.size, mimeType: asset.mimeType });
      record("Developer report selected for local review");
    } catch { setError("Report selection failed."); }
  };
  return <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
    <Text accessibilityRole="header" style={{ fontSize: 24 }}>PhoneBridge</Text>
    <Text>Local diagnostics. Nothing is sent automatically.</Text>
    <Button title="Refresh diagnostics" onPress={() => void refresh()} />
    <Button title="Allow Bluetooth status access" onPress={() => void bluetooth()} />
    {error ? <Text>{error}</Text> : null}
    {snapshot ? <Text selectable>{JSON.stringify(snapshot, null, 2)}</Text> : null}
    {bluetoothStatus ? <Text selectable>{JSON.stringify(bluetoothStatus, null, 2)}</Text> : null}
    <Text accessibilityRole="header">Developer reports</Text>
    <Text>Select a previously exported report to inspect file metadata. Contents are not read or uploaded. Review and redact reports before attaching them to chat.</Text>
    <Button title="Select developer report" onPress={() => void chooseReport()} />
    {report ? <><Text selectable>{JSON.stringify(report, null, 2)}</Text><Button title="Clear selected report" onPress={() => setReport(null)} /></> : null}
    <Text accessibilityRole="header">PhoneBridge session events</Text>
    <Text selectable>{events.join("\n") || "No events recorded."}</Text>
    <Button title="Clear session events" onPress={() => setEvents([])} />
    <Button title="Share displayed diagnostics and events" onPress={() => {
      void Share.share({message: JSON.stringify({snapshot, bluetoothStatus, events}, null, 2)}).catch(() => setError("Sharing failed."));
    }} />
  </ScrollView>;
}
