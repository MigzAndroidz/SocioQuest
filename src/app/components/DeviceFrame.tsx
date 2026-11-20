import React, { useEffect, useState } from "react";
import { C, dither, rpgBorder } from "../game/palette";
import { Smartphone, RotateCw, Maximize2, Sparkles } from "lucide-react";

export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;
export const ASPECT_RATIO = VIRTUAL_WIDTH / VIRTUAL_HEIGHT; // 16:9

export async function toggleFullscreenAndOrientation() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      if (screen.orientation && "lock" in screen.orientation) {
        await (screen.orientation as any).lock("landscape").catch(() => {});
      }
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  } catch {}
}

export function useIsFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== "undefined" ? !!document.fullscreenElement : false
  );

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  return isFullscreen;
}

function useWindowDimensions() {
  const [dim, setDim] = useState({
    w: typeof window !== "undefined" ? window.innerWidth : VIRTUAL_WIDTH,
    h: typeof window !== "undefined" ? window.innerHeight : VIRTUAL_HEIGHT,
  });

  useEffect(() => {
    const handleResize = () => {
      setDim({ w: window.innerWidth, h: window.innerHeight });
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  return dim;
}

export function DeviceFrame({ children }: { children: React.ReactNode }) {
  const { w, h } = useWindowDimensions();
  const isPortrait = h > w;

  // Calculate maximum fit scale while maintaining 16:9
  const scale = Math.min(w / VIRTUAL_WIDTH, h / VIRTUAL_HEIGHT);
  const targetW = VIRTUAL_WIDTH * scale;
  const targetH = VIRTUAL_HEIGHT * scale;

  return (
    <div
      style={{
        width: "100vw",
        height: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: C.nearBlack,
        ...dither(C.nearBlack, C.woodDark, 3),
        overflow: "hidden",
        position: "relative",
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
        boxSizing: "border-box",
        overscrollBehavior: "none",
        touchAction: "manipulation",
        WebkitUserSelect: "none",
        userSelect: "none",
        WebkitTouchCallout: "none",
      }}
    >
      {/* 1280x720 Viewport Container scaled to screen */}
      <div
        style={{
          width: targetW,
          height: targetH,
          position: "relative",
          overflow: "hidden",
          boxShadow: `0 0 32px rgba(0, 0, 0, 0.95), 0 0 0 2px ${C.woodBrown}`,
          backgroundColor: C.capizNavyDark,
        }}
      >
        <div
          id="socioquest-viewport"
          style={{
            width: VIRTUAL_WIDTH,
            height: VIRTUAL_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            position: "absolute",
            top: 0,
            left: 0,
            overflow: "hidden",
            backgroundColor: C.capizNavyDark,
            touchAction: "manipulation",
          }}
        >
          {children}
        </div>
      </div>

      {/* Candlelit 1872 "Rotate Device to Landscape" Overlay (Portrait Only) */}
      {isPortrait && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            backgroundColor: C.nearBlack,
            background: `radial-gradient(circle at 50% 40%, ${C.mahogany} 0%, ${C.nearBlack} 85%)`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px 28px",
            textAlign: "center",
          }}
        >
          {/* Ornate Mahogany Plaque */}
          <div
            style={{
              maxWidth: 360,
              backgroundColor: C.mahogany92,
              padding: "32px 24px",
              ...rpgBorder(true, 4),
              boxShadow: `0 12px 36px rgba(0,0,0,0.9), 0 0 0 3px ${C.nearBlack}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
            }}
          >
            {/* Rotating Device Graphic */}
            <div
              style={{
                position: "relative",
                width: 72,
                height: 72,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                className="sq-candle-flicker"
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(232, 168, 56, 0.35) 0%, rgba(232, 168, 56, 0) 70%)",
                }}
              />
              <div
                style={{
                  transform: "rotate(-90deg)",
                  transition: "transform 0.4s ease-in-out",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Smartphone size={44} color={C.gold} />
              </div>
              <div
                style={{
                  position: "absolute",
                  top: -2,
                  right: -2,
                  animation: "spin 4s linear infinite",
                }}
              >
                <RotateCw size={18} color={C.goldLight} />
              </div>
            </div>

            {/* Header & Description */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: C.gold, fontSize: 13 }}>✦</span>
              <div
                style={{
                  fontFamily: "Georgia, serif",
                  fontWeight: "bold",
                  fontSize: 17,
                  color: C.gold,
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                }}
              >
                Rotate to Landscape
              </div>
              <span style={{ color: C.gold, fontSize: 13 }}>✦</span>
            </div>

            <div
              style={{
                fontFamily: "Georgia, serif",
                fontSize: 13,
                lineHeight: 1.5,
                color: C.parchment,
              }}
            >
              SocioQuest is crafted for an immersive 16:9 widescreen historical adventure. Please turn your device horizontally to investigate the 1872 colonial archives.
            </div>

            {/* Button to request fullscreen */}
            <button
              type="button"
              onClick={toggleFullscreenAndOrientation}
              style={{
                marginTop: 6,
                padding: "10px 18px",
                backgroundColor: C.woodDark,
                color: C.goldLight,
                ...rpgBorder(false, 3),
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 12,
                fontWeight: "bold",
                fontFamily: "Georgia, serif",
              }}
            >
              <Maximize2 size={15} color={C.gold} />
              <span>ENTER FULLSCREEN</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
