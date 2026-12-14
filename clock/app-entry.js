const isCapacitorApp = typeof import.meta.env !== "undefined" && import.meta.env.VITE_CAPACITOR_APP;

if (isCapacitorApp) {
  await import("./capacitor-adapter.js");
} else {
  await import("./web-preview.js");
}

await import("./renderer.js");
