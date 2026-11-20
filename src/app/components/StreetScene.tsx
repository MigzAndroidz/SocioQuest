import React, { useEffect, useState, useRef } from "react";
import { C, rpgBorder } from "../game/palette";
import { Text } from "./Pixel";
import { MessageSquare, Sparkles, Footprints, Flag } from "lucide-react";
import defaultArchivalBg from "../../assets/backgrounds/archival_room.jpg";
import type { ChapterId } from "../game/story";

// Eager checks for per-chapter backgrounds if dropped into src/assets/backgrounds/
const emptyBgModules = import.meta.glob<{ default: string }>(
  "../../assets/backgrounds/archival_room_empty.{png,jpg,webp}",
  { eager: true }
);
const ch2BgModules = import.meta.glob<{ default: string }>(
  "../../assets/backgrounds/ch2_printshop.{png,jpg,webp}",
  { eager: true }
);
const ch3BgModules = import.meta.glob<{ default: string }>(
  "../../assets/backgrounds/ch3_katipunan_hall.{png,jpg,webp}",
  { eager: true }
);
const ch4BgModules = import.meta.glob<{ default: string }>(
  "../../assets/backgrounds/ch4_kawit_hall.{png,jpg,webp}",
  { eager: true }
);

const ch1BgUrl = Object.values(emptyBgModules)[0]?.default || defaultArchivalBg;
const ch2BgUrl = Object.values(ch2BgModules)[0]?.default;
const ch3BgUrl = Object.values(ch3BgModules)[0]?.default;
const ch4BgUrl = Object.values(ch4BgModules)[0]?.default;

// Protagonist sprite
const protagonistModules = import.meta.glob<{ default: string }>(
  "../../assets/characters/protagonist.{png,jpg,webp}",
  { eager: true }
);
const protagonistSpriteUrl = Object.values(protagonistModules)[0]?.default;

export function StreetScene({
  chapterId = 1,
  onTalkToWitness,
  onInspectAnomaly,
}: {
  chapterId?: ChapterId;
  onTalkToWitness: () => void;
  onInspectAnomaly: () => void;
}) {
  // Player horizontal position in 1280px coordinate space
  // Bounds: min 140px (left doorway), max 1120px
  const [playerX, setPlayerX] = useState(240);
  const [facing, setFacing] = useState<"right" | "left">("right");
  const [isWalking, setIsWalking] = useState(false);
  const [walkTick, setWalkTick] = useState(0);
  const [idleTick, setIdleTick] = useState(0);

  // Targets (proportions from 1280px width)
  const TABLE_DOC_X = 665;
  const WITNESS_NPC_X = 896;

  // Proximities
  const nearDocument = Math.abs(playerX - TABLE_DOC_X) < 115;
  const nearWitnesses = Math.abs(playerX - WITNESS_NPC_X) < 125;

  // Movement keys ref & tap-to-walk target ref
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const targetXRef = useRef<number | null>(null);

  // Idle breathing / walk bob timer
  useEffect(() => {
    const timer = setInterval(() => {
      setIdleTick((t) => (t + 1) % 1000);
    }, 50);
    return () => clearInterval(timer);
  }, []);

  // Keyboard navigation & interaction
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") {
        targetXRef.current = null;
        keysRef.current.left = true;
      }
      if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") {
        targetXRef.current = null;
        keysRef.current.right = true;
      }
      if (e.key === "e" || e.key === "E" || e.key === "Enter" || e.key === " ") {
        if (nearDocument) {
          onInspectAnomaly();
        } else if (nearWitnesses) {
          onTalkToWitness();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") {
        keysRef.current.left = false;
      }
      if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") {
        keysRef.current.right = false;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // Smooth movement tick (continuous hold + tap-to-walk support)
    let animId: number;
    const moveLoop = () => {
      const speed = 5.5;
      if (keysRef.current.left && !keysRef.current.right) {
        targetXRef.current = null;
        setPlayerX((x) => Math.max(130, x - speed));
        setFacing("left");
        setIsWalking(true);
        setWalkTick((t) => t + 1);
      } else if (keysRef.current.right && !keysRef.current.left) {
        targetXRef.current = null;
        setPlayerX((x) => Math.min(1120, x + speed));
        setFacing("right");
        setIsWalking(true);
        setWalkTick((t) => t + 1);
      } else if (targetXRef.current !== null) {
        setPlayerX((currentX) => {
          if (targetXRef.current === null) return currentX;
          const target = targetXRef.current;
          const diff = target - currentX;
          if (Math.abs(diff) <= speed) {
            targetXRef.current = null;
            setIsWalking(false);
            return target;
          }
          setFacing(diff > 0 ? "right" : "left");
          setIsWalking(true);
          setWalkTick((t) => t + 1);
          return diff > 0 ? currentX + speed : currentX - speed;
        });
      } else {
        setIsWalking(false);
      }
      animId = requestAnimationFrame(moveLoop);
    };
    animId = requestAnimationFrame(moveLoop);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      cancelAnimationFrame(animId);
    };
  }, [nearDocument, nearWitnesses, onInspectAnomaly, onTalkToWitness]);

  // Height: ~32% of 720 = 230px
  const charHeight = 230;
  const charWidth = 115;
  const floorBottom = 95;

  // Walk bob animation
  const bobY = isWalking ? Math.sin(walkTick * 0.3) * 4 : Math.sin(idleTick * 0.1) * 1.5;

  // Chapter-specific labels & ambient styling
  const chapterConfig = {
    1: {
      inspectLabel: "INSPECT 1872 DECREE",
      talkLabel: "TALK WITH WITNESS",
      locationTag: "Colonial Manila Archival Vault (1872)",
      bgUrl: ch1BgUrl,
      glowColor: "rgba(201, 46, 53, 0.55)",
      ambientWarmth: "rgba(232, 168, 56, 0.24)",
    },
    2: {
      inspectLabel: "INSPECT PRINTING PROOF",
      talkLabel: "TALK WITH REFORMIST",
      locationTag: "La Solidaridad Printshop, Madrid & Barcelona (1889)",
      bgUrl: ch2BgUrl || ch1BgUrl,
      glowColor: "rgba(232, 168, 56, 0.65)",
      ambientWarmth: "rgba(244, 179, 35, 0.28)",
    },
    3: {
      inspectLabel: "INSPECT SECRET PACT",
      talkLabel: "TALK WITH KATIPUNERO",
      locationTag: "Underground Katipunan Assembly, Tondo (1896)",
      bgUrl: ch3BgUrl || ch1BgUrl,
      glowColor: "rgba(201, 46, 53, 0.75)",
      ambientWarmth: "rgba(180, 40, 40, 0.22)",
    },
    4: {
      inspectLabel: "INSPECT 1898 DECLARATION",
      talkLabel: "TALK WITH COMPOSER",
      locationTag: "Ancestral Balcony of Kawit, Cavite (June 12, 1898)",
      bgUrl: ch4BgUrl || ch1BgUrl,
      glowColor: "rgba(232, 168, 56, 0.65)",
      ambientWarmth: "rgba(244, 214, 138, 0.30)",
    },
  }[chapterId] || {
    inspectLabel: "INSPECT 1872 DECREE",
    talkLabel: "TALK WITH WITNESS",
    locationTag: "Colonial Manila Archival Vault (1872)",
    bgUrl: ch1BgUrl,
    glowColor: "rgba(201, 46, 53, 0.55)",
    ambientWarmth: "rgba(232, 168, 56, 0.24)",
  };

  return (
    <div
      style={{
        position: "relative",
        width: 1280,
        height: 720,
        overflow: "hidden",
        backgroundColor: C.nearBlack,
      }}
    >
      {/* 1. Background Backplate */}
      <img
        src={chapterConfig.bgUrl}
        alt={chapterConfig.locationTag}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 1280,
          height: 720,
          objectFit: "cover",
          imageRendering: "pixelated",
          filter:
            chapterId === 3
              ? "brightness(0.85) contrast(1.12) sepia(0.2)"
              : chapterId === 4
              ? "brightness(1.02) contrast(1.02)"
              : "brightness(0.94) contrast(1.04)",
        }}
      />

      {/* 1B. CHAPTER-SPECIFIC HISTORICAL SETTING ENHANCEMENTS */}
      {/* Chapter 3: Red Katipunan Flag (KKK) on wall - STRICTLY NO 1898 FLAG */}
      {chapterId === 3 && (
        <div
          style={{
            position: "absolute",
            top: 140,
            left: 360,
            width: 140,
            height: 90,
            backgroundColor: "#B82329",
            border: `2px solid #580E12`,
            boxShadow: `0 8px 24px rgba(0,0,0,0.85)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
            transform: "rotate(-2deg)",
            opacity: 0.92,
          }}
        >
          <span
            style={{
              fontFamily: "serif",
              fontWeight: "bold",
              fontSize: 28,
              color: "#F8F1E0",
              letterSpacing: "0.22em",
              textShadow: "1px 1px 0 #580E12",
              paddingLeft: 6,
            }}
          >
            K.K.K.
          </span>
        </div>
      )}

      {/* Chapter 4: Historic 1898 Philippine Flag on Kawit Balcony */}
      {chapterId === 4 && (
        <div
          style={{
            position: "absolute",
            top: 135,
            left: 350,
            width: 160,
            height: 90,
            backgroundColor: "#0038A8",
            border: `2px solid #0E0805`,
            boxShadow: `0 8px 24px rgba(0,0,0,0.85)`,
            display: "flex",
            overflow: "hidden",
            zIndex: 10,
            opacity: 0.95,
          }}
        >
          {/* Top Blue Band, Bottom Red Band */}
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 45, backgroundColor: "#162B46" }} />
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 45, backgroundColor: "#C92E35" }} />
          {/* White Triangle with Golden Sun */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: 0,
              height: 0,
              borderTop: "45px solid transparent",
              borderBottom: "45px solid transparent",
              borderLeft: "78px solid #F8F1E0",
              zIndex: 2,
            }}
          />
          {/* Golden Sun on White Triangle */}
          <div
            style={{
              position: "absolute",
              left: 20,
              top: 35,
              width: 20,
              height: 20,
              borderRadius: "50%",
              backgroundColor: "#E8A838",
              boxShadow: "0 0 8px #E8A838",
              zIndex: 3,
            }}
          />
        </div>
      )}

      {/* 2. Atmospheric Candlelight / Gaslight Ambient Warmth */}
      <div
        className="sq-candle-flicker"
        style={{
          position: "absolute",
          top: "22%",
          left: "48%",
          width: 420,
          height: 380,
          transform: "translateX(-50%)",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${chapterConfig.ambientWarmth} 0%, rgba(18, 35, 62, 0) 70%)`,
          pointerEvents: "none",
        }}
      />

      {/* 2B. Tap-to-Walk Floor Plane (Covers walkable colonial wooden floor) */}
      <div
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const clickX = ((e.clientX - rect.left) / rect.width) * 1280;
          targetXRef.current = Math.max(130, Math.min(1120, clickX));
        }}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 320,
          zIndex: 12,
          cursor: "pointer",
          touchAction: "none",
        }}
      />

      {/* 3. CENTER WOODEN TABLE: Anomalous Document Interactable (~x: 52%, bottom: 32%) */}
      <div
        className="sq-pulse"
        style={{
          position: "absolute",
          left: "52%",
          bottom: "32%",
          transform: "translate(-50%, 0)",
          width: 64,
          height: 30,
          borderRadius: "50%",
          background: `radial-gradient(ellipse at center, ${chapterConfig.glowColor} 0%, rgba(201, 46, 53, 0) 75%)`,
          pointerEvents: "none",
          zIndex: 15,
        }}
      />

      {/* Floating Parchment "Inspect" Badge when player approaches center table */}
      {nearDocument && (
        <button
          type="button"
          onClick={onInspectAnomaly}
          style={{
            position: "absolute",
            left: "52%",
            bottom: "39%",
            transform: "translateX(-50%)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            minHeight: 46,
            padding: "10px 18px",
            backgroundColor: C.parchment,
            ...rpgBorder(true, 3),
            boxShadow: `0 6px 18px rgba(0,0,0,0.85), 0 0 0 2px ${C.nearBlack}`,
            zIndex: 35,
            touchAction: "manipulation",
          }}
        >
          <Sparkles size={16} color={C.redWax} />
          <Text size={12} weight={700} color={C.sepiaInk}>
            {chapterConfig.inspectLabel}
          </Text>
        </button>
      )}

      {/* 4. LOCAL WITNESS ON THE RIGHT (~x: 70%): Clean Proximity Hotspot */}
      {nearWitnesses && (
        <button
          type="button"
          onClick={onTalkToWitness}
          style={{
            position: "absolute",
            left: "70%",
            bottom: "52%",
            transform: "translateX(-50%)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            minHeight: 46,
            padding: "10px 18px",
            backgroundColor: C.parchment,
            ...rpgBorder(true, 3),
            boxShadow: `0 6px 18px rgba(0,0,0,0.85), 0 0 0 2px ${C.nearBlack}`,
            zIndex: 35,
            touchAction: "manipulation",
          }}
        >
          <MessageSquare size={16} color={C.woodBrown} />
          <Text size={12} weight={700} color={C.sepiaInk}>
            {chapterConfig.talkLabel}
          </Text>
        </button>
      )}

      {/* 5. IMAGE-BASED PIXEL-ART PROTAGONIST RENDERER */}
      {protagonistSpriteUrl && (
        <div
          style={{
            position: "absolute",
            left: playerX - charWidth / 2,
            bottom: floorBottom,
            width: charWidth,
            height: charHeight,
            zIndex: 25,
            pointerEvents: "none",
          }}
        >
          {/* Ground Floor Shadow */}
          <div
            style={{
              position: "absolute",
              bottom: -2,
              left: "50%",
              transform: "translateX(-50%)",
              width: charWidth * 0.85,
              height: 18,
              backgroundColor: "rgba(14, 8, 5, 0.72)",
              borderRadius: "50%",
              zIndex: 1,
            }}
          />

          {/* Character Pixel-Art Sprite with Walk Bob and Direction Flip */}
          <div
            style={{
              width: "100%",
              height: "100%",
              position: "relative",
              zIndex: 2,
              transform: `scaleX(${facing === "left" ? -1 : 1}) translateY(${bobY}px)`,
              transformOrigin: "bottom center",
              transition: "transform 0.08s ease-out",
            }}
          >
            <img
              src={protagonistSpriteUrl}
              alt="Protagonist Historical Researcher"
              draggable={false}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                imageRendering: "pixelated",
                display: "block",
              }}
            />
          </div>
        </div>
      )}

      {/* 6. Mobile Touch Movement Buttons (Bottom-Left: Pointer Events & >=48px Hitboxes) */}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: 28,
          display: "flex",
          gap: 14,
          zIndex: 40,
        }}
      >
        <button
          type="button"
          aria-label="Walk Left"
          onPointerDown={(e) => {
            e.preventDefault();
            targetXRef.current = null;
            keysRef.current.left = true;
            try {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            } catch {}
          }}
          onPointerUp={(e) => {
            keysRef.current.left = false;
            try {
              (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
            } catch {}
          }}
          onPointerLeave={() => (keysRef.current.left = false)}
          onPointerCancel={() => (keysRef.current.left = false)}
          style={{
            width: 52,
            height: 52,
            borderRadius: 4,
            backgroundColor: C.mahogany92,
            ...rpgBorder(false, 3),
            color: C.goldLight,
            fontSize: 22,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            touchAction: "none",
            userSelect: "none",
            WebkitUserSelect: "none",
          }}
        >
          ◀
        </button>
        <button
          type="button"
          aria-label="Walk Right"
          onPointerDown={(e) => {
            e.preventDefault();
            targetXRef.current = null;
            keysRef.current.right = true;
            try {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            } catch {}
          }}
          onPointerUp={(e) => {
            keysRef.current.right = false;
            try {
              (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
            } catch {}
          }}
          onPointerLeave={() => (keysRef.current.right = false)}
          onPointerCancel={() => (keysRef.current.right = false)}
          style={{
            width: 52,
            height: 52,
            borderRadius: 4,
            backgroundColor: C.mahogany92,
            ...rpgBorder(false, 3),
            color: C.goldLight,
            fontSize: 22,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            touchAction: "none",
            userSelect: "none",
            WebkitUserSelect: "none",
          }}
        >
          ▶
        </button>
      </div>

      {/* 7. Bottom Archival Vault Indicator */}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: "50%",
          transform: "translateX(-50%)",
          padding: "5px 16px",
          backgroundColor: C.mahogany92,
          ...rpgBorder(false, 3),
          display: "flex",
          alignItems: "center",
          gap: 6,
          zIndex: 40,
        }}
      >
        <Footprints size={13} color={C.goldLight} />
        <Text size={11} color={C.ivoryText}>
          {chapterConfig.locationTag}
        </Text>
      </div>
    </div>
  );
}
