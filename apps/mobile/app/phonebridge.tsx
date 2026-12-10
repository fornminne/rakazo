import { useState } from "react";
import { Button, ScrollView, Text, Platform, Share } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";

type Snapshot = Record<string, string | number | boolean | null>;
const bridge = Platform.OS === "android"
  ? requireOptionalNativeModule<{getDiagnostics(): Promise<Snapshot>}>("RakazoPhoneBridge")
  : null;

export default function PhoneBridgeScreen() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
  const refresh = async () => {
    setError("");
    setSnapshot(null);
    if (!bridge) { setError("PhoneBridge requires a custom Android build."); return; }
    try { setSnapshot(await bridge.getDiagnostics()); }
    catch { setError("Diagnostics unavailable."); }
  };
  return <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
    <Text accessibilityRole="header" style={{ fontSize: 24 }}>PhoneBridge</Text>
    <Text>Local diagnostics. Nothing is sent automatically.</Text>
    <Button title="Refresh diagnostics" onPress={() => void refresh()} />
    {error ? <Text>{error}</Text> : null}
    {snapshot ? <>
      <Text selectable>{JSON.stringify(snapshot, null, 2)}</Text>
      <Button title="Share displayed diagnostics" onPress={() => {
        void Share.share({message: JSON.stringify(snapshot, null, 2)}).catch(() => setError("Sharing failed."));
      }} />
    </> : null}
  </ScrollView>;
}
