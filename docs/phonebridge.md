# PhoneBridge experimental Android patch

The local Expo module is autolinked from apps/mobile/modules. The /phonebridge route displays user-requested diagnostics and offers the Android share sheet. No data is automatically sent to agents.

Implemented: manufacturer/model, Android version and SDK, battery percentage, uptime, app version, Bluetooth Classic and BLE hardware support, and Bluetooth enabled status after Android permission approval. A bounded in-memory session event list records diagnostic and permission outcomes. It is not system Logcat or Rakazo-wide logging.

Not implemented: Bluetooth scanning or connections, app inventory, system log collection, agent dispatch, remote shell, or privileged access. For developer diagnostics, export an Android bug report manually, review/redact it, and attach it to the desired Rakazo chat.

A custom Android build is required; Expo Go and the existing Play Store binary do not contain the module. Build and device testing remain required. See docs/mobile-release.md for upstream release instructions.
