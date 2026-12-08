import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import Swal from "sweetalert2";
import { PwaContext } from "./pwaContextValue";

function detectPlatform() {
  if (typeof window === "undefined") {
    return {
      os: "other",
      isAppleMobile: false,
      isMacSafari: false,
      isChromium: false,
      isSupportedBrowser: false,
    };
  }

  const ua = window.navigator.userAgent || "";
  const platform = window.navigator.platform || "";
  const maxTouchPoints = window.navigator.maxTouchPoints || 0;

  const isIPad =
    /iPad/i.test(ua) || (platform === "MacIntel" && maxTouchPoints > 1);
  const isIPhone = /iPhone|iPod/i.test(ua);
  const isAppleMobile = isIPad || isIPhone;
  const isAndroid = /Android/i.test(ua);
  const isWindows = /Win/i.test(platform) || /Windows/i.test(ua);
  const isMac = !isAppleMobile && (/Mac/i.test(platform) || /Macintosh/i.test(ua));
  const isLinux = !isAndroid && (/Linux/i.test(platform) || /Linux/i.test(ua));

  const isFirefox = /Firefox|FxiOS/i.test(ua);
  const isChromium =
    /Chrome|Chromium|Edg|OPR|SamsungBrowser|CriOS/i.test(ua) && !isFirefox;
  const isSafari = /Safari/i.test(ua) && !isChromium && !isFirefox;
  const isMacSafari = isMac && isSafari;

  let os = "other";
  if (isIPad) os = "ipados";
  else if (isIPhone) os = "ios";
  else if (isAndroid) os = "android";
  else if (isWindows) os = "windows";
  else if (isMac) os = "macos";
  else if (isLinux) os = "linux";

  const isSupportedBrowser =
    isAppleMobile || isChromium || isMacSafari || isAndroid;

  return {
    os,
    isAppleMobile,
    isMacSafari,
    isChromium,
    isSupportedBrowser,
  };
}

function checkStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    window.navigator.standalone === true ||
    document.referrer.includes("android-app://")
  );
}

export function PwaProvider({ children }) {
  const [deferredPrompt, setDeferredPrompt] = useState(() =>
    typeof window !== "undefined" ? window.__deferredPwaPrompt || null : null
  );
  const [isStandalone, setIsStandalone] = useState(checkStandalone);
  const [isInstalled, setIsInstalled] = useState(
    () =>
      checkStandalone() ||
      (typeof window !== "undefined" && Boolean(window.__pwaInstalled))
  );
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [justReconnected, setJustReconnected] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const platformInfo = useMemo(() => detectPlatform(), []);

  useState(() => {
    if (
      import.meta.env.DEV &&
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
      return true;
    }
    return false;
  });

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      setInterval(() => {
        registration.update().catch(() => {});
      }, 60 * 60 * 1000);
    },
    onRegisterError(error) {
      console.error("Service Worker registration error:", error);
    },
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const handleDisplayChange = () => {
      const standalone = checkStandalone();
      setIsStandalone(standalone);
      if (standalone) {
        setIsInstalled(true);
        setDeferredPrompt(null);
        window.__deferredPwaPrompt = null;
      }
    };

    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      window.__deferredPwaPrompt = event;
      setDeferredPrompt(event);
    };

    const handleAppInstalled = () => {
      window.__deferredPwaPrompt = null;
      window.__pwaInstalled = true;
      setDeferredPrompt(null);
      setIsInstalled(true);
      setInstallModalOpen(false);
      Swal.fire({
        icon: "success",
        title: "HubCenter Installed!",
        text: "App icon has been added to your device. Launch HubCenter anytime directly from your home screen or desktop.",
        background: "#0a0a0a",
        color: "#fff",
        confirmButtonColor: "#8b5cf6",
        timer: 3500,
        customClass: {
          popup: "rounded-[2rem] border border-white/10 shadow-2xl",
        },
      });
    };

    const handleOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setJustReconnected(false);
    };

    if (typeof navigator !== "undefined" && navigator.getInstalledRelatedApps) {
      navigator
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0) {
            setIsInstalled(true);
          }
        })
        .catch(() => {});
    }

    mediaQuery.addEventListener?.("change", handleDisplayChange);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      mediaQuery.removeEventListener?.("change", handleDisplayChange);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!justReconnected) return;
    const timer = setTimeout(() => setJustReconnected(false), 3500);
    return () => clearTimeout(timer);
  }, [justReconnected]);

  const activePrompt =
    deferredPrompt ||
    (typeof window !== "undefined" ? window.__deferredPwaPrompt : null);

  const showInstallButton =
    !isStandalone &&
    !isInstalled &&
    (Boolean(activePrompt) || platformInfo.isSupportedBrowser);

  const triggerInstall = useCallback(async () => {
    const promptEvent =
      deferredPrompt ||
      (typeof window !== "undefined" ? window.__deferredPwaPrompt : null);

    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === "accepted") {
          window.__deferredPwaPrompt = null;
          setDeferredPrompt(null);
          setIsInstalled(true);
          setInstallModalOpen(false);
        }
        return choice?.outcome || "dismissed";
      } catch (err) {
        console.error("PWA install prompt failed:", err);
        setInstallModalOpen(true);
        return "error";
      }
    }

    setInstallModalOpen(true);
    return platformInfo.isAppleMobile ? "ios-guide" : "browser-guide";
  }, [deferredPrompt, platformInfo.isAppleMobile]);

  const updateApp = useCallback(async () => {
    await updateServiceWorker(true);
  }, [updateServiceWorker]);

  const closeUpdatePrompt = useCallback(() => {
    setNeedRefresh(false);
    setOfflineReady(false);
  }, [setNeedRefresh, setOfflineReady]);

  const value = useMemo(
    () => ({
      isOnline,
      justReconnected,
      isStandalone,
      isInstalled,
      canNativePrompt: Boolean(activePrompt),
      showInstallButton,
      platformInfo,
      needRefresh,
      offlineReady,
      installModalOpen,
      setInstallModalOpen,
      triggerInstall,
      updateApp,
      closeUpdatePrompt,
    }),
    [
      isOnline,
      justReconnected,
      isStandalone,
      isInstalled,
      activePrompt,
      showInstallButton,
      platformInfo,
      needRefresh,
      offlineReady,
      installModalOpen,
      triggerInstall,
      updateApp,
      closeUpdatePrompt,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}
