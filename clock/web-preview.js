if (!window.clockApp) {
  const defaultState = {
    alarms: [],
    cities: [
      { name: "New York", zone: "America/New_York" },
      { name: "London", zone: "Europe/London" },
      { name: "Tokyo", zone: "Asia/Tokyo" }
    ],
    settings: {
      accent: "#48a2ff",
      background: "aurora",
      font: "Inter",
      use24Hour: false,
      seconds: true,
      sound: "classic",
      soundVolume: 90,
      startupAtLogin: false,
      missedAlarmBehavior: "ring",
      startupView: "dashboard",
      fullscreenStyle: "liquid"
    },
    focus: { workMinutes: 25, breakMinutes: 5, sessions: 0 }
  };
  const key = "sohaib-clock-state";
  const readState = () => {
    try {
      return { ...defaultState, ...JSON.parse(localStorage.getItem(key) || "{}") };
    } catch (error) {
      console.error("Could not read browser clock data:", error);
      return structuredClone(defaultState);
    }
  };

  window.clockApp = {
    loadState: async () => readState(),
    saveState: async (state) => localStorage.setItem(key, JSON.stringify(state)),
    loadCityCatalog: async () => {
      const response = await fetch("city-catalog.json");
      if (!response.ok) throw new Error(`City catalog request failed (${response.status}).`);
      return response.json();
    },
    toggleFullscreen: async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return false;
      }
      await document.documentElement.requestFullscreen();
      return true;
    },
    fullscreenState: async () => Boolean(document.fullscreenElement),
    toggleFloating: async () => {
      if (window.floatingClockWindow && !window.floatingClockWindow.closed) {
        window.floatingClockWindow.close();
        window.floatingClockWindow = null;
        return false;
      }
      window.floatingClockWindow = window.open(
        `${location.pathname}?mode=floating`,
        "sohaib-clock-floating",
        "popup,width=360,height=250,resizable=yes"
      );
      return Boolean(window.floatingClockWindow);
    },
    closeWindow: async () => window.close(),
    minimizeWindow: async () => {},
    maximizeWindow: async () => {},
    notifyAlarm: async (label) => {
      if (!("Notification" in window)) return;
      if (Notification.permission === "default") await Notification.requestPermission();
      if (Notification.permission === "granted") new Notification(label || "Sohaib Clock alarm");
    },
    setLaunchAtLogin: async () => {
      throw new Error("Launch at sign-in is only available in the Windows desktop app.");
    },
    onSystemResume: (callback) => {
      const listener = () => {
        if (document.visibilityState === "visible") callback();
      };
      document.addEventListener("visibilitychange", listener);
      return () => document.removeEventListener("visibilitychange", listener);
    },
    onFullscreenChange: (callback) => {
      const listener = () => callback(Boolean(document.fullscreenElement));
      document.addEventListener("fullscreenchange", listener);
      return () => document.removeEventListener("fullscreenchange", listener);
    }
  };
}
