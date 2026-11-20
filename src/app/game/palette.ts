import type React from "react";

// SocioQuest — Candlelit 1872 Colonial Pixel-Adventure Palette
export const C = {
  // Primary HUD & UI Chrome
  mahogany: "#1C110A",
  mahogany92: "rgba(28, 17, 10, 0.92)",
  woodBrown: "#513629",
  woodDark: "#2D1C14",
  nearBlack: "#0E0805",

  // Atmosphere & System Screen Backdrops
  capizNavy: "#12233E",
  capizNavyDark: "#0A1220",
  heritageNavy: "#162B46",

  // Parchment & Document Surfaces
  parchment: "#E5D2AE",
  parchmentLight: "#F2E9D8",
  sepiaInk: "#2B1A10",
  sepiaMuted: "#826955",
  ivoryText: "#F2E9D8",

  // Accents & CTAs
  gold: "#E8A838",
  goldSunrise: "#F4B323",
  goldLight: "#FEDE8A",
  goldShadow: "#9A6714",

  // Semantics & Status
  redWax: "#C92E35",
  redWaxBg: "rgba(201, 46, 53, 0.16)",
  greenArchival: "#315B43",
  greenArchivalBg: "rgba(49, 91, 67, 0.18)",
} as const;

/** Hard-edged 2px checkerboard dither between two colonial tones */
export function dither(a: string, b: string, px = 2): React.CSSProperties {
  return {
    backgroundColor: a,
    backgroundImage: `conic-gradient(${b} 0 25%, ${a} 0 50%, ${b} 0 75%, ${a} 0)`,
    backgroundSize: `${px * 2}px ${px * 2}px`,
  };
}

/** Sparse speckle dither for authentic parchment or aged timber texture */
export function speckle(a: string, b: string, px = 4): React.CSSProperties {
  return {
    backgroundColor: a,
    backgroundImage: `conic-gradient(${b} 0 25%, ${a} 0)`,
    backgroundSize: `${px}px ${px}px`,
  };
}

/** Classic 1872 indie RPG double-framed border:
 *  Outer: 2px solid #0E0805
 *  Inner bevel: 2px solid #513629
 *  Active highlight: 1px in #E8A838 (Candlelight Gold)
 */
export function rpgBorder(active = false, radius = 3): React.CSSProperties {
  return {
    borderRadius: radius,
    border: `2px solid ${C.nearBlack}`,
    boxShadow: active
      ? `inset 0 0 0 1px ${C.gold}, inset 0 1px 0 0 ${C.goldLight}, 0 2px 0 0 ${C.nearBlack}`
      : `inset 0 0 0 1px ${C.woodBrown}, 0 2px 0 0 ${C.nearBlack}`,
  };
}

/** Crisp tactile RPG button styling with 0-blur pixel bevel */
export function rpgButton(variant: "gold" | "mahogany" | "wood" | "parchment" = "gold", down = false): React.CSSProperties {
  const styles: Record<string, React.CSSProperties> = {
    gold: {
      backgroundColor: down ? C.goldShadow : C.gold,
      color: C.mahogany,
      border: `2px solid ${C.nearBlack}`,
      boxShadow: down
        ? `inset 0 2px 0 0 ${C.goldShadow}`
        : `inset 0 1px 0 0 ${C.goldLight}, 0 2px 0 0 ${C.goldShadow}`,
      transform: down ? "translateY(1px)" : "none",
    },
    mahogany: {
      backgroundColor: down ? C.woodDark : C.mahogany92,
      color: C.ivoryText,
      border: `2px solid ${C.nearBlack}`,
      boxShadow: down
        ? `inset 0 0 0 1px ${C.woodDark}`
        : `inset 0 0 0 1px ${C.woodBrown}, 0 2px 0 0 ${C.nearBlack}`,
      transform: down ? "translateY(1px)" : "none",
    },
    wood: {
      backgroundColor: down ? C.woodDark : C.woodBrown,
      color: C.ivoryText,
      border: `2px solid ${C.nearBlack}`,
      boxShadow: down
        ? `inset 0 0 0 1px ${C.woodDark}`
        : `inset 0 1px 0 0 ${C.gold}, 0 2px 0 0 ${C.nearBlack}`,
      transform: down ? "translateY(1px)" : "none",
    },
    parchment: {
      backgroundColor: down ? C.parchment : C.parchmentLight,
      color: C.sepiaInk,
      border: `2px solid ${C.nearBlack}`,
      boxShadow: down
        ? `inset 0 1px 0 0 ${C.sepiaMuted}`
        : `inset 0 1px 0 0 #FFFFFF, 0 2px 0 0 ${C.nearBlack}`,
      transform: down ? "translateY(1px)" : "none",
    },
  };
  return styles[variant] ?? styles.gold;
}

export const FONT = {
  header: '"Lora", Georgia, serif',
  ui: '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  mono: '"VT323", monospace',
};
