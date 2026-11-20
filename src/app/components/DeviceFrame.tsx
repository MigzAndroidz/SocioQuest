import React, { useEffect, useState } from "react";
import { C, dither } from "../game/palette";

export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;
export const ASPECT_RATIO = VIRTUAL_WIDTH / VIRTUAL_HEIGHT; // 16:9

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

  // Calculate maximum fit scale while maintaining 16:9
  const scale = Math.min(w / VIRTUAL_WIDTH, h / VIRTUAL_HEIGHT);
  const targetW = VIRTUAL_WIDTH * scale;
  const targetH = VIRTUAL_HEIGHT * scale;

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: C.nearBlack,
        ...dither(C.nearBlack, C.woodDark, 3),
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* 1280x720 Viewport Container scaled to screen */}
      <div
        style={{
          width: targetW,
          height: targetH,
          position: "relative",
          overflow: "hidden",
          boxShadow: `0 0 24px rgba(0, 0, 0, 0.9), 0 0 0 2px ${C.woodBrown}`,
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
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
