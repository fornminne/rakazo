import { useState } from "react";
import { Button, ScrollView, Text, Platform, Share, PermissionsAndroid } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";

type Snapshot = Record<string, string | number | boolean | null>;
const bridge = Platform.OS === "android"
  ? requireOptionalNativeModule<{getDiagnostics(): Promise<Snapshot>}>("RakazoPhoneBridge")
  : null;

export default function PhoneBridgeScreen() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const record = (message: string) => setEvents(previous => [...previous, new Date().toISOString() + " " + message].slice(-50));
  const refresh = async () => {
    setError("");
    setSnapshot(null);
    if (!bridge) { setError("PhoneBridge requires a custom Android build."); return; }
    try { setSnapshot(await bridge.getDiagnostics()); record("Diagnostic snapshot collected"); }
    catch { setError("Diagnostics unavailable."); record("Diagnostic collection failed"); }
  };
  const bluetooth = async () => {
    if (Platform.OS !== "android" || Number(Platform.Version) < 31) { await refresh(); return; }
    try {
      const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
      record(result === PermissionsAndroid.RESULTS.GRANTED ? "Bluetooth permission granted" : "Bluetooth permission not granted");
      await refresh();
    } catch { setError("Bluetooth permission request failed."); record("Permission request failed"); }
  };
  return <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
    <Text accessibilityRole="header" style={{ fontSize: 24 }}>PhoneBridge</Text>
    <Text>Local diagnostics. Nothing is sent automatically.</Text>
    <Button title="Refresh diagnostics" onPress={() => void refresh()} />
    <Button title="Allow Bluetooth status access" onPress={() => void bluetooth()} />
    {error ? <Text>{error}</Text> : null}
    {snapshot ? <Text selectable>{JSON.stringify(snapshot, null, 2)}</Text> : null}
    <Text accessibilityRole="header">PhoneBridge session events</Text>
    <Text selectable>{events.join("\n") || "No events recorded."}</Text>
    <Button title="Clear session events" onPress={() => setEvents([])} />
    <Button title="Share displayed diagnostics and events" onPress={() => {
      void Share.share({message: JSON.stringify({snapshot, events}, null, 2)}).catch(() => setError("Sharing failed."));
    }} />
  </ScrollView>;
}
