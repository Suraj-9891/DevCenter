import React, { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  FiAlertTriangle,
  FiCamera,
  FiCheckCircle,
  FiMonitor,
  FiPause,
  FiPlay,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiUpload,
  FiZap,
} from "react-icons/fi";

const PREFERRED_FORMATS = [
  "qr_code",
  "code_128",
  "code_39",
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "itf",
  "data_matrix",
];

function classifyCameraError(err) {
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return {
      code: "SecurityError",
      permission: "blocked",
      message:
        "Live camera requires HTTPS (or localhost). Open this app over HTTPS or use manual search / photo upload below.",
    };
  }
  const name = err?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return {
      code: name,
      permission: "denied",
      message:
        "Camera permission was denied. Enable camera access in your browser site settings, then tap Retry Camera.",
    };
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return {
      code: name,
      permission: "unavailable",
      message:
        "No camera hardware was detected on this device. Upload a barcode/QR photo or enter the code manually.",
    };
  }
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return {
      code: name,
      permission: "busy",
      message:
        "Camera is currently in use by another app or tab. Close the other camera app and tap Retry Camera.",
    };
  }
  if (name === "SecurityError") {
    return {
      code: name,
      permission: "blocked",
      message:
        "Camera access is restricted in this browser context. Ensure HTTPS is active and permissions are allowed.",
    };
  }
  return {
    code: name || "CameraError",
    permission: "error",
    message:
      err?.message ||
      "Unable to start live camera preview. Tap Retry Camera or use manual code entry below.",
  };
}

function drawCoverFrame(srcVideo, destCanvas, mirrored = false) {
  if (!srcVideo || !destCanvas) return;
  const vw = srcVideo.videoWidth;
  const vh = srcVideo.videoHeight;
  if (!vw || !vh) return;

  const dw = destCanvas.clientWidth || 360;
  const dh = destCanvas.clientHeight || 300;
  if (destCanvas.width !== dw || destCanvas.height !== dh) {
    destCanvas.width = dw;
    destCanvas.height = dh;
  }

  const ctx = destCanvas.getContext("2d");
  if (!ctx) return;

  const scale = Math.max(dw / vw, dh / vh);
  const drawW = vw * scale;
  const drawH = vh * scale;
  const dx = (dw - drawW) / 2;
  const dy = (dh - drawH) / 2;

  ctx.save();
  if (mirrored) {
    ctx.translate(dw, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(srcVideo, dx, dy, drawW, drawH);
  ctx.restore();
}

/**
 * Cross-device mobile-first live camera barcode & QR scanner with
 * dual-engine GPU <video> + automatic/toggleable live <canvas> mirror fallback,
 * multi-lens deviceId switching, torch control, and lifecycle cleanup.
 */
function LiveCameraScanner({
  active = true,
  onScan,
  showControls = true,
  showManualInput = true,
  showPhotoUpload = true,
  placeholder = "Type SKU, Barcode, Seal No., or Order ID...",
  instructionText = "Align Product Barcode or Parcel QR inside the frame",
  submitLabel = "Find",
  compact = false,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const mirrorCanvasRef = useRef(null);
  const streamRef = useRef(null);
  const trackRef = useRef(null);
  const detectorRef = useRef(null);
  const onScanRef = useRef(onScan);
  const lastScanRef = useRef({ value: "", ts: 0 });
  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const frameTickRef = useRef(0);
  const videoPaintSeenRef = useRef(false);

  const [facingMode, setFacingMode] = useState("environment");
  const [cameras, setCameras] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [sessionNonce, setSessionNonce] = useState(0);
  const [cameraStatus, setCameraStatus] = useState(active ? "initializing" : "idle");
  const [permissionStatus, setPermissionStatus] = useState("prompt");
  const [cameraError, setCameraError] = useState(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [previewMode, setPreviewMode] = useState("auto"); // "auto" | "mirror"
  const [autoMirrorEngaged, setAutoMirrorEngaged] = useState(false);
  const [detectedFlash, setDetectedFlash] = useState("");
  const [manualCode, setManualCode] = useState("");

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const cameraApiSupported =
    typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

  const releaseMediaResources = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore cleanup stop errors
        }
      });
      streamRef.current = null;
    }
    trackRef.current = null;
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch {
        // ignore video detach errors
      }
    }
  }, []);

  const emitScanResult = useCallback((rawValue) => {
    const clean = (rawValue || "").toString().trim();
    if (!clean) return;
    const now = Date.now();
    if (
      lastScanRef.current.value === clean &&
      now - lastScanRef.current.ts < 1800
    ) {
      return;
    }
    lastScanRef.current = { value: clean, ts: now };
    setDetectedFlash(clean);
    setTimeout(() => {
      setDetectedFlash((prev) => (prev === clean ? "" : prev));
    }, 1400);
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(60);
    }
    if (typeof onScanRef.current === "function") {
      onScanRef.current(clean);
    }
  }, []);

  // Query browser camera permission passively
  useEffect(() => {
    let alive = true;
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "camera" })
        .then((perm) => {
          if (!alive) return;
          setPermissionStatus(perm.state || "prompt");
          perm.onchange = () => {
            if (alive) setPermissionStatus(perm.state || "prompt");
          };
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, []);

  // Pause & resume cleanly when mobile browser moves background/foreground
  useEffect(() => {
    const handleVisibility = () => {
      if (!active) return;
      if (document.hidden) {
        releaseMediaResources();
        setTorchOn(false);
        setCameraStatus("paused");
      } else {
        setCameraStatus("initializing");
        setSessionNonce((n) => n + 1);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [active, releaseMediaResources]);

  const showMirrorLayer = previewMode === "mirror" || autoMirrorEngaged;
  const mirrorLayerRef = useRef(showMirrorLayer);
  useEffect(() => {
    mirrorLayerRef.current = showMirrorLayer;
  }, [showMirrorLayer]);

  // Primary MediaStream + Throttled Barcode/QR Decode + Watchdog Effect
  useEffect(() => {
    if (!active) {
      releaseMediaResources();
      return;
    }
    if (!cameraApiSupported) return;

    let cancelled = false;
    let watchdogTimer = null;
    videoPaintSeenRef.current = false;

    const getBarcodeDetector = async () => {
      if (detectorRef.current) return detectorRef.current;
      if (typeof window === "undefined" || !("BarcodeDetector" in window)) return null;
      try {
        let formats = PREFERRED_FORMATS;
        if (typeof window.BarcodeDetector.getSupportedFormats === "function") {
          const supported = await window.BarcodeDetector.getSupportedFormats();
          const overlap = PREFERRED_FORMATS.filter((f) => supported.includes(f));
          if (overlap.length > 0) formats = overlap;
        }
        detectorRef.current = new window.BarcodeDetector({ formats });
        return detectorRef.current;
      } catch {
        return null;
      }
    };

    const acquireStream = async () => {
      const constraintPlans = selectedDeviceId
        ? [
            { video: { deviceId: { exact: selectedDeviceId } }, audio: false },
            { video: { facingMode: { ideal: facingMode } }, audio: false },
            { video: true, audio: false },
          ]
        : [
            {
              video: {
                facingMode: { ideal: facingMode },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: false,
            },
            { video: { facingMode: { ideal: facingMode } }, audio: false },
            { video: true, audio: false },
          ];

      let lastErr = null;
      for (const constraints of constraintPlans) {
        try {
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
          lastErr = err;
          if (
            err?.name === "NotAllowedError" ||
            err?.name === "PermissionDeniedError" ||
            err?.name === "SecurityError"
          ) {
            throw err;
          }
        }
      }
      throw lastErr || new Error("Camera stream failed");
    };

    const startCameraStream = async () => {
      releaseMediaResources();
      const stream = await acquireStream();

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const [videoTrack] = stream.getVideoTracks();
      trackRef.current = videoTrack || null;

      if (videoTrack) {
        videoTrack.onended = () => {
          if (!cancelled) {
            setTorchOn(false);
            setCameraStatus("paused");
          }
        };
      }

      try {
        const caps =
          videoTrack && typeof videoTrack.getCapabilities === "function"
            ? videoTrack.getCapabilities()
            : null;
        setTorchSupported(Boolean(caps?.torch));
        setTorchOn(false);
      } catch {
        setTorchSupported(false);
      }

      if (navigator.mediaDevices?.enumerateDevices) {
        navigator.mediaDevices
          .enumerateDevices()
          .then((devices) => {
            if (cancelled) return;
            const cams = devices
              .filter((d) => d.kind === "videoinput")
              .map((d, idx) => ({
                deviceId: d.deviceId,
                label: d.label || `Camera ${idx + 1}`,
              }));
            setCameras(cams);
          })
          .catch(() => {});
      }

      const videoEl = videoRef.current;
      if (!videoEl) return;

      videoEl.setAttribute("playsinline", "true");
      videoEl.setAttribute("webkit-playsinline", "true");
      videoEl.setAttribute("autoplay", "true");
      videoEl.muted = true;
      videoEl.autoplay = true;
      videoEl.srcObject = stream;

      if (typeof videoEl.requestVideoFrameCallback === "function") {
        const markPainted = () => {
          videoPaintSeenRef.current = true;
        };
        try {
          videoEl.requestVideoFrameCallback(markPainted);
        } catch {
          // ignore unsupported rVFC
        }
      }

      const waitForPlayableVideo = () =>
        new Promise((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve();
          };
          const handleReady = async () => {
            try {
              await videoEl.play();
            } catch {
              // ignore autoplay block if muted frames still arrive
            }
            finish();
          };
          if (videoEl.readyState >= 1) {
            handleReady();
          } else {
            videoEl.onloadedmetadata = handleReady;
            videoEl.onloadeddata = handleReady;
            setTimeout(handleReady, 850);
          }
        });

      await waitForPlayableVideo();
      if (cancelled) return;

      setAutoMirrorEngaged(false);
      setPermissionStatus("granted");
      setCameraError(null);
      setCameraStatus("active");

      const initialVideoTime = videoEl.currentTime || 0;
      watchdogTimer = setTimeout(() => {
        if (cancelled) return;
        const vid = videoRef.current;
        if (
          vid &&
          vid.readyState >= 2 &&
          vid.videoWidth > 0 &&
          (vid.paused || (!videoPaintSeenRef.current && vid.currentTime <= initialVideoTime))
        ) {
          setAutoMirrorEngaged(true);
        }
      }, 1250);

      const detector = await getBarcodeDetector();

      const decodeNextFrame = async () => {
        if (cancelled) return;
        const vid = videoRef.current;
        const canvas = canvasRef.current;

        if (vid && canvas && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
          frameTickRef.current += 1;

          // Keep live visible mirror canvas synced whenever Mirror/Compat mode is active
          if (mirrorLayerRef.current && mirrorCanvasRef.current) {
            drawCoverFrame(vid, mirrorCanvasRef.current, facingMode === "user");
          }

          canvas.width = vid.videoWidth;
          canvas.height = vid.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);

            if (detector) {
              try {
                const codes = await detector.detect(canvas);
                if (!cancelled && codes.length > 0 && codes[0]?.rawValue) {
                  emitScanResult(codes[0].rawValue);
                }
              } catch {
                // fallback to jsQR below
              }
            }

            if (!cancelled) {
              try {
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
                  inversionAttempts:
                    frameTickRef.current % 3 === 0 ? "attemptBoth" : "dontInvert",
                });
                if (decoded?.data) {
                  emitScanResult(decoded.data);
                }
              } catch {
                // ignore frame read error
              }
            }
          }
        }

        if (!cancelled) {
          timerRef.current = setTimeout(() => {
            rafRef.current = requestAnimationFrame(decodeNextFrame);
          }, 95);
        }
      };

      rafRef.current = requestAnimationFrame(decodeNextFrame);
    };

    startCameraStream().catch((err) => {
      if (cancelled) return;
      releaseMediaResources();
      const info = classifyCameraError(err);
      setPermissionStatus(info.permission);
      setCameraError(info.message);
      setCameraStatus("error");
    });

    return () => {
      cancelled = true;
      if (watchdogTimer) clearTimeout(watchdogTimer);
      releaseMediaResources();
    };
  }, [
    active,
    cameraApiSupported,
    facingMode,
    selectedDeviceId,
    sessionNonce,
    emitScanResult,
    releaseMediaResources,
  ]);

  const handleToggleTorch = async () => {
    const track = trackRef.current;
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleSwitchCamera = () => {
    setCameraError(null);
    setCameraStatus("initializing");
    if (cameras.length > 1) {
      const currentIdx = cameras.findIndex((c) => c.deviceId === selectedDeviceId);
      const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % cameras.length : 1 % cameras.length;
      setSelectedDeviceId(cameras[nextIdx].deviceId);
    } else {
      setSelectedDeviceId("");
      setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
    }
  };

  const handleRetryCamera = () => {
    setCameraError(null);
    setAutoMirrorEngaged(false);
    setCameraStatus("initializing");
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
    setSessionNonce((n) => n + 1);
  };

  const handlePauseResume = () => {
    if (cameraStatus === "active" || cameraStatus === "initializing") {
      releaseMediaResources();
      setTorchOn(false);
      setCameraStatus("paused");
    } else {
      handleRetryCamera();
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);

        if (typeof window !== "undefined" && "BarcodeDetector" in window) {
          try {
            const detector = new window.BarcodeDetector({ formats: PREFERRED_FORMATS });
            const hits = await detector.detect(canvas);
            if (hits.length > 0 && hits[0]?.rawValue) {
              emitScanResult(hits[0].rawValue);
              return;
            }
          } catch {
            // fallback to jsQR
          }
        }

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: "attemptBoth",
        });
        if (decoded?.data) {
          emitScanResult(decoded.data);
        } else {
          setCameraError(
            "No barcode or QR code could be read from that photo. Ensure sharp focus or enter code below."
          );
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const effectiveStatus = !cameraApiSupported
    ? "unsupported"
    : !active
    ? "idle"
    : cameraError
    ? "error"
    : cameraStatus === "idle"
    ? "initializing"
    : cameraStatus;

  const isStreamStage =
    effectiveStatus === "active" || effectiveStatus === "initializing";

  const activeLensLabel = selectedDeviceId
    ? cameras.find((c) => c.deviceId === selectedDeviceId)?.label || "Camera Lens"
    : facingMode === "environment"
    ? "Rear Camera Active"
    : "Front Camera Active";

  const statusMeta = {
    active: {
      label: activeLensLabel,
      dot: "bg-emerald-400 animate-pulse",
      pill: "bg-emerald-500/20 border-emerald-500/40 text-emerald-200",
    },
    initializing: {
      label: "Starting Camera...",
      dot: "bg-amber-400 animate-ping",
      pill: "bg-amber-500/20 border-amber-500/40 text-amber-200",
    },
    paused: {
      label: "Camera Paused",
      dot: "bg-slate-400",
      pill: "bg-slate-800 border-white/15 text-slate-300",
    },
    error: {
      label: "Camera Attention Needed",
      dot: "bg-rose-400",
      pill: "bg-rose-500/20 border-rose-500/40 text-rose-200",
    },
    unsupported: {
      label: "Camera Unsupported",
      dot: "bg-rose-400",
      pill: "bg-rose-500/20 border-rose-500/40 text-rose-200",
    },
    idle: {
      label: "Camera Standby",
      dot: "bg-slate-400",
      pill: "bg-slate-800 border-white/15 text-slate-300",
    },
  }[effectiveStatus];

  return (
    <div className="space-y-3.5">
      {/* Status & Permission Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border font-bold ${statusMeta.pill}`}
        >
          <span className={`w-2 h-2 rounded-full ${statusMeta.dot}`} />
          <span className="truncate max-w-[175px]">{statusMeta.label}</span>
        </span>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-white/10 text-slate-400 font-semibold">
          <FiShield
            size={11}
            className={permissionStatus === "granted" ? "text-emerald-400" : "text-amber-400"}
          />
          Permission:{" "}
          <span className="text-slate-200 capitalize">{permissionStatus}</span>
        </span>
      </div>

      {/* Explicit-Height Live Viewfinder (no backdrop-blur over GPU video texture) */}
      <div
        className={`relative w-full ${
          compact ? "h-[260px] sm:h-[300px]" : "h-[300px] sm:h-[360px]"
        } rounded-2xl overflow-hidden bg-black border ${
          detectedFlash
            ? "border-emerald-400 ring-2 ring-emerald-400/50"
            : "border-white/15"
        } shadow-2xl transition-colors`}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          disablePictureInPicture
          className="relative z-[1] block w-full h-full object-cover bg-black"
          style={{
            opacity: isStreamStage ? 1 : 0,
            transform:
              facingMode === "user" && !selectedDeviceId
                ? "scaleX(-1) translateZ(0)"
                : "translateZ(0)",
          }}
        />

        {/* Dual-Engine Live Canvas Frame Mirror (guarantees visible preview even if mobile GPU hides <video>) */}
        <canvas
          ref={mirrorCanvasRef}
          aria-label="Live camera frame fallback mirror"
          className={`absolute inset-0 z-[2] w-full h-full object-cover pointer-events-none ${
            isStreamStage && showMirrorLayer ? "opacity-100" : "opacity-0"
          }`}
        />

        <canvas ref={canvasRef} className="hidden" />

        {/* Active Scanning Reticle & Animated Laser */}
        {effectiveStatus === "active" && (
          <div className="absolute inset-0 z-[3] pointer-events-none flex flex-col items-center justify-between p-4 sm:p-5">
            <div className="px-3 py-1 rounded-full bg-black/80 border border-white/15 text-[11px] font-bold text-slate-100 text-center">
              {instructionText}
            </div>

            <div className="relative w-[74%] max-w-[250px] h-[150px] sm:h-[175px]">
              <span
                className={`absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 rounded-tl-xl transition-colors ${
                  detectedFlash ? "border-emerald-400" : "border-amber-400"
                }`}
              />
              <span
                className={`absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 rounded-tr-xl transition-colors ${
                  detectedFlash ? "border-emerald-400" : "border-amber-400"
                }`}
              />
              <span
                className={`absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 rounded-bl-xl transition-colors ${
                  detectedFlash ? "border-emerald-400" : "border-amber-400"
                }`}
              />
              <span
                className={`absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 rounded-br-xl transition-colors ${
                  detectedFlash ? "border-emerald-400" : "border-amber-400"
                }`}
              />

              <div
                className={`absolute inset-x-3 h-0.5 rounded-full animate-scan-line ${
                  detectedFlash
                    ? "bg-emerald-400 shadow-[0_0_16px_#34d399]"
                    : "bg-amber-400 shadow-[0_0_14px_#f59e0b]"
                }`}
              />
            </div>

            {detectedFlash ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-xs font-black shadow-lg">
                <FiCheckCircle size={13} /> Scanned: {detectedFlash}
              </div>
            ) : (
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-200 bg-black/75 px-2.5 py-0.5 rounded-full">
                {showMirrorLayer ? "Compat Live View • " : ""}
                QR • EAN-13 • Code-128
              </div>
            )}
          </div>
        )}

        {/* Initializing Spinner Overlay */}
        {effectiveStatus === "initializing" && (
          <div className="absolute inset-0 z-[4] bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center gap-3">
            <div className="w-11 h-11 rounded-full border-2 border-amber-400/20 border-t-amber-400 animate-spin" />
            <p className="text-sm font-bold text-white">Opening device camera...</p>
            <p className="text-xs text-slate-400 max-w-xs">
              Approve the browser camera prompt when asked to display the live viewfinder.
            </p>
          </div>
        )}

        {/* Paused Overlay */}
        {effectiveStatus === "paused" && (
          <div className="absolute inset-0 z-[4] bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center gap-3">
            <FiCamera size={32} className="text-slate-400" />
            <p className="text-sm font-bold text-slate-200">Camera Preview Paused</p>
            <button
              type="button"
              onClick={handleRetryCamera}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
            >
              <FiPlay size={14} /> Resume Camera
            </button>
          </div>
        )}

        {/* Standby Overlay */}
        {effectiveStatus === "idle" && (
          <div className="absolute inset-0 z-[4] bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center gap-2">
            <FiCamera size={34} className="text-violet-400" />
            <p className="text-sm font-bold text-slate-200">Scanner Ready</p>
            <p className="text-xs text-slate-400">
              Start scanning to activate your live rear camera feed.
            </p>
          </div>
        )}

        {/* Error / Unsupported Overlay */}
        {(effectiveStatus === "error" || effectiveStatus === "unsupported") && (
          <div className="absolute inset-0 z-[4] bg-slate-950/95 flex flex-col items-center justify-center p-5 text-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <FiAlertTriangle size={22} />
            </div>
            <p className="text-xs sm:text-sm font-semibold text-rose-200 max-w-sm leading-relaxed">
              {!cameraApiSupported
                ? "Camera API is unavailable in this browser or context. Use photo upload or manual search below."
                : cameraError}
            </p>
            {cameraApiSupported && (
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRetryCamera}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black cursor-pointer"
                >
                  <FiRefreshCw size={13} /> Retry Camera
                </button>
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  <FiCamera size={13} /> Try Other Lens
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Camera Hardware & Viewfinder Mode Controls */}
      {showControls && active && cameraApiSupported && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePauseResume}
            className="flex-1 min-w-[100px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-bold cursor-pointer"
          >
            {effectiveStatus === "paused" || effectiveStatus === "error" ? (
              <>
                <FiPlay size={13} className="text-emerald-400" /> Start Camera
              </>
            ) : (
              <>
                <FiPause size={13} className="text-amber-400" /> Pause
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRetryCamera}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-bold cursor-pointer"
            title="Restart Camera Stream"
          >
            <FiRefreshCw size={13} /> Restart
          </button>

          {(cameras.length > 1 || facingMode === "user") && (
            <button
              type="button"
              onClick={handleSwitchCamera}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-200 text-xs font-bold cursor-pointer"
            >
              <FiCamera size={13} />
              {cameras.length > 2
                ? "Switch Lens"
                : facingMode === "environment"
                ? "Front Cam"
                : "Rear Cam"}
            </button>
          )}

          <button
            type="button"
            onClick={() => setPreviewMode((m) => (m === "auto" ? "mirror" : "auto"))}
            title="Switch to Compat Canvas mirror if preview looks black on your phone"
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
              showMirrorLayer
                ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200"
                : "bg-slate-900 hover:bg-slate-800 border-white/10 text-slate-300"
            }`}
          >
            <FiMonitor size={13} />
            {showMirrorLayer ? "Compat View" : "HD View"}
          </button>

          {torchSupported && (
            <button
              type="button"
              onClick={handleToggleTorch}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                torchOn
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-slate-900 hover:bg-slate-800 border-white/10 text-slate-200"
              }`}
            >
              <FiZap size={13} />
              {torchOn ? "Flash On" : "Flash"}
            </button>
          )}
        </div>
      )}

      {/* Photo Upload Fallback */}
      {showPhotoUpload && (
        <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-slate-200 hover:bg-slate-800 text-xs font-bold cursor-pointer">
          <FiUpload size={14} className="text-cyan-400" />
          <span>Scan from Barcode / QR Photo</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageUpload}
          />
        </label>
      )}

      {/* Manual Code Fallback */}
      {showManualInput && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualCode.trim()) return;
            emitScanResult(manualCode.trim());
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <FiSearch
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={placeholder}
              className="w-full bg-slate-950 border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer shrink-0"
          >
            {submitLabel}
          </button>
        </form>
      )}
    </div>
  );
}

export default LiveCameraScanner;
