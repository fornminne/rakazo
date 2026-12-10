import * as DocumentPicker from "expo-document-picker";
import { requireOptionalNativeModule } from "expo-modules-core";
import { useState } from "react";
import { Button, Linking, Platform, ScrollView, Share, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type {
  PhoneBluetoothStatusData,
  PhoneDiagnosticResultData,
} from "../lib/devices/phonebridge-diagnostics";
import {
  normalizePhoneBluetoothStatus,
  normalizePhoneDiagnostics,
} from "../lib/devices/phonebridge-diagnostics";
import { requestBluetoothPermission } from "../lib/devices/phonebridge-permissions";
import { useSideInsets } from "../lib/layout/side-insets";
import { useMobileTokens, useThemedStyles } from "../lib/native/native";
import { createSettingsPageStyles } from "../lib/settings/settings-page-styles";

const bridge =
  Platform.OS === "android"
    ? requireOptionalNativeModule<{
        getDiagnostics(): Promise<unknown>;
        getBluetoothStatus(): Promise<unknown>;
      }>("RakazoPhoneBridge")
    : null;

export default function PhoneBridgeScreen() {
  const sideInsets = useSideInsets();
  const styles = useThemedStyles(createSettingsPageStyles);
  const tokens = useMobileTokens();
  const label = { color: tokens.foreground };
  const [snapshot, setSnapshot] = useState<PhoneDiagnosticResultData | null>(null);
  const [bluetoothStatus, setBluetoothStatus] = useState<PhoneBluetoothStatusData | null>(null);
  const [report, setReport] = useState<{ name: string; size?: number; mimeType?: string } | null>(
    null,
  );
  const [error, setError] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const record = (message: string) =>
    setEvents((previous) => [...previous, new Date().toISOString() + " " + message].slice(-50));

  const refresh = async () => {
    setError("");
    setSnapshot(null);
    if (!bridge) {
      setError("PhoneBridge requires a custom Android build.");
      return;
    }
    try {
      const result = normalizePhoneDiagnostics(await bridge.getDiagnostics());
      setSnapshot(result);
      if (result.status !== "ok") {
        setError("Invalid or unavailable diagnostic response.");
        record("Diagnostic validation failed");
        return;
      }
      record("Diagnostic snapshot collected");
    } catch {
      setSnapshot({ status: "unavailable" });
      setError("Diagnostics unavailable.");
      record("Diagnostic collection failed");
    }
  };

  const bluetooth = async () => {
    setError("");
    setBluetoothStatus(null);
    if (!bridge) {
      setError("PhoneBridge requires a custom Android build.");
      return;
    }
    if (Number(Platform.Version) >= 31) {
      try {
        const granted = await requestBluetoothPermission();
        if (!granted) {
          setBluetoothStatus({ status: "permission_required" });
          record("Bluetooth permission not granted");
          return;
        }
        record("Bluetooth permission granted");
      } catch {
        setBluetoothStatus({ status: "unavailable" });
        setError("Bluetooth permission request failed.");
        record("Permission request failed");
        return;
      }
    }
    try {
      const result = normalizePhoneBluetoothStatus(await bridge.getBluetoothStatus());
      setBluetoothStatus(result);
      if (result.status === "unavailable") {
        setError("Bluetooth status unavailable or invalid.");
      }
      record("Bluetooth status checked: " + result.status);
    } catch {
      setBluetoothStatus({ status: "unavailable" });
      setError("Bluetooth status unavailable.");
      record("Bluetooth status read failed");
    }
  };

  const chooseReport = async () => {
    setError("");
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["text/plain", "application/zip", "application/json"],
        copyToCacheDirectory: false,
        multiple: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) return;
      setReport({ name: asset.name, size: asset.size, mimeType: asset.mimeType });
      record("Developer report selected for local review");
    } catch {
      setError("Report selection failed.");
    }
  };

  return (
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <ScrollView
        style={sideInsets}
        contentContainerStyle={[styles.content, { gap: 16 }]}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text accessibilityRole="header" style={[label, { fontSize: 24 }]}>
          PhoneBridge
        </Text>
        <Text style={label}>Local diagnostics. Nothing is sent automatically.</Text>
        <Button title="Refresh diagnostics" onPress={() => void refresh()} />
        <Button title="Allow Bluetooth status access" onPress={() => void bluetooth()} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {snapshot ? (
          <Text selectable style={label}>
            {JSON.stringify(snapshot, null, 2)}
          </Text>
        ) : null}
        {bluetoothStatus ? (
          <Text selectable style={label}>
            {JSON.stringify(bluetoothStatus, null, 2)}
          </Text>
        ) : null}
        {bluetoothStatus?.status === "permission_required" ? (
          <Button
            title="Open Android app settings"
            onPress={() => {
              void Linking.openSettings().catch(() => setError("Could not open Android settings."));
            }}
          />
        ) : null}
        <Text accessibilityRole="header" style={label}>
          Developer reports
        </Text>
        <Text style={label}>
          Select an exported report to inspect file metadata. Contents are not read or uploaded.
          Review and redact reports before attaching them to chat.
        </Text>
        <Button title="Select developer report" onPress={() => void chooseReport()} />
        {report ? (
          <>
            <Text selectable style={label}>
              {JSON.stringify(report, null, 2)}
            </Text>
            <Button title="Clear selected report" onPress={() => setReport(null)} />
          </>
        ) : null}
        <Text accessibilityRole="header" style={label}>
          PhoneBridge session events
        </Text>
        <Text selectable style={label}>
          {events.join("\n") || "No events recorded."}
        </Text>
        <Button title="Clear session events" onPress={() => setEvents([])} />
        <Button
          title="Share displayed diagnostics and events"
          onPress={() => {
            void Share.share({
              message: JSON.stringify({ snapshot, bluetoothStatus, events }, null, 2),
            }).catch(() => setError("Sharing failed."));
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
