// Locked palette — no other colour may appear.
export const PAPER = "#FFFFFF";
export const GROUND = "#F4F6FA";
export const NAVY = "#2D4964";
export const INK = "#1A263C";
export const MAGENTA = "#E8018A";
export const CYAN = "#0A96E5";
export const FOG = "#B7C2D8";
export const GHOST = "#D6DCE8";

/**
 * Secondary lines. The written brief asks for Fog, but Fog on Paper/Ground is ~1.7:1 and
 * unreadable at 40% headline size; the guide film sets them dark. Swap to FOG here to
 * follow the brief to the letter.
 */
export const SECONDARY = NAVY;

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const DURATION = 15 * FPS; // 450 frames

export const FONT = "Nunito, 'Inter', sans-serif";
export const CARD_RADIUS = 18;
export const CARD_SHADOW = "0 12px 24px rgba(45,73,100,0.08)";
export const CARD_SHADOW_LIT = "0 20px 38px rgba(45,73,100,0.17)";
