import React, { useState } from "react";
import { C, rpgBorder } from "../../game/palette";
import { Header, Text, Mono, PixelButton } from "../../components/Pixel";
import { CH1_TEMPORAL_CARDS, type TemporalCard } from "../../game/story";
import { Clock, ShieldAlert, ArrowLeftRight, CheckCircle2 } from "lucide-react";

export function TemporalAnomaly({
  threatLevel,
  onAddThreat,
  onSuccess,
  onCancel,
}: {
  threatLevel: number;
  onAddThreat: (amount: number) => void;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  // Slot 1 is permanently anchored (Jan 1, 1872)
  const anchorCard = CH1_TEMPORAL_CARDS.find((c) => c.stage === 1)!;

  // The other 3 cards start in a shuffled or non-chronological order
  const [activeCards, setActiveCards] = useState<TemporalCard[]>([
    CH1_TEMPORAL_CARDS.find((c) => c.stage === 4)!,
    CH1_TEMPORAL_CARDS.find((c) => c.stage === 2)!,
    CH1_TEMPORAL_CARDS.find((c) => c.stage === 3)!,
  ]);

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCardClick = (idx: number) => {
    if (selectedIdx === null) {
      setSelectedIdx(idx);
    } else if (selectedIdx === idx) {
      setSelectedIdx(null);
    } else {
      // Swap cards
      const next = [...activeCards];
      const temp = next[selectedIdx];
      next[selectedIdx] = next[idx];
      next[idx] = temp;
      setActiveCards(next);
      setSelectedIdx(null);
      setErrorMsg(null);
    }
  };

  const handleVerify = () => {
    // Check if stages are 2, 3, 4 in order
    const isCorrect =
      activeCards[0].stage === 2 &&
      activeCards[1].stage === 3 &&
      activeCards[2].stage === 4;

    if (isCorrect) {
      onSuccess();
    } else {
      setErrorMsg("Chronological sequence incorrect! Timeline dissonance adds 15% Threat.");
      onAddThreat(15);
    }
  };

  return (
    <div
      style={{
        width: 1280,
        height: 720,
        backgroundColor: C.woodDark,
        padding: "28px 36px",
        display: "flex",
        flexDirection: "column",
        gap: 20,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Top Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 18px",
          backgroundColor: C.mahogany92,
          ...rpgBorder(false, 3),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Clock size={18} color={C.gold} />
          <Header size={18} color={C.gold}>
            TEMPORAL ANOMALY: RECONSTRUCT 1872 CHRONOLOGY
          </Header>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <ShieldAlert size={14} color={threatLevel > 50 ? C.redWax : C.gold} />
            <Mono size={13} color={threatLevel > 50 ? C.redWax : C.ivoryText}>
              THREAT LEVEL: {threatLevel}%
            </Mono>
          </div>
          <PixelButton variant="mahogany" onClick={onCancel}>
            BACK TO EXPLORATION
          </PixelButton>
        </div>
      </div>

      {/* Instructions Banner */}
      <div
        style={{
          padding: "12px 18px",
          backgroundColor: C.mahogany92,
          ...rpgBorder(false, 3),
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <Text size={13} weight={600} color={C.ivoryText}>
            Reorder the historical events leading up to the 1872 Bagumbayan martyrdom.
          </Text>
          <Text size={11} color={C.goldLight} style={{ display: "block", marginTop: 2 }}>
            Tap any card to select, then tap another card to swap positions (or drag directly).
          </Text>
        </div>
        {selectedIdx !== null ? (
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", backgroundColor: C.woodDark, borderRadius: 3, border: `1px solid ${C.gold}` }}>
            <ArrowLeftRight size={14} color={C.gold} />
            <Mono size={12} color={C.gold}>
              STAGE {selectedIdx + 2} SELECTED — TAP TARGET TO SWAP
            </Mono>
          </div>
        ) : (
          <Mono size={11} color={C.sepiaMuted}>
            TOUCH-SAFE REORDERING ENABLED
          </Mono>
        )}
      </div>

      {/* 4-Stage Chronology Continuum Track */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 16,
          flex: 1,
        }}
      >
        {/* Slot 1: Locked Anchor */}
        <div
          style={{
            backgroundColor: C.parchment,
            padding: 18,
            borderRadius: 4,
            border: `2px solid ${C.greenArchival}`,
            boxShadow: `0 0 0 2px ${C.nearBlack}, inset 0 2px 0 0 ${C.greenArchival}`,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            position: "relative",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ padding: "3px 8px", backgroundColor: C.greenArchival, borderRadius: 2 }}>
              <Mono size={11} color="#FFFFFF">
                STAGE 1 • ANCHOR
              </Mono>
            </span>
            <CheckCircle2 size={16} color={C.greenArchival} />
          </div>
          <Mono size={14} color={C.woodBrown}>
            {anchorCard.date}
          </Mono>
          <Text size={14} weight={700} color={C.sepiaInk}>
            {anchorCard.title}
          </Text>
          <Text size={12} color={C.sepiaInk} style={{ lineHeight: 1.5 }}>
            {anchorCard.description}
          </Text>
          <div style={{ marginTop: "auto" }}>
            <Mono size={11} color={C.greenArchival}>
              STATUS: HISTORICALLY VERIFIED
            </Mono>
          </div>
        </div>

        {/* Slots 2 to 4: Movable Cards */}
        {activeCards.map((card, i) => {
          const isSelected = selectedIdx === i;
          const isSwapTarget = selectedIdx !== null && selectedIdx !== i;

          return (
            <div
              key={card.id}
              draggable={true}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", i.toString());
                setSelectedIdx(i);
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const srcIdx = parseInt(e.dataTransfer.getData("text/plain"), 10);
                if (!isNaN(srcIdx) && srcIdx !== i) {
                  const next = [...activeCards];
                  const temp = next[srcIdx];
                  next[srcIdx] = next[i];
                  next[i] = temp;
                  setActiveCards(next);
                  setSelectedIdx(null);
                  setErrorMsg(null);
                }
              }}
              onClick={() => handleCardClick(i)}
              style={{
                backgroundColor: isSelected
                  ? C.woodBrown
                  : isSwapTarget
                  ? "rgba(242, 233, 216, 0.95)"
                  : C.parchment,
                padding: 18,
                borderRadius: 4,
                border: isSelected
                  ? `2px solid ${C.gold}`
                  : isSwapTarget
                  ? `2px dashed ${C.gold}`
                  : `2px solid ${C.nearBlack}`,
                boxShadow: isSelected
                  ? `0 0 0 3px ${C.goldLight}, 0 8px 24px rgba(244, 179, 35, 0.4)`
                  : isSwapTarget
                  ? `0 0 12px rgba(244, 179, 35, 0.35)`
                  : `0 3px 0 0 ${C.nearBlack}`,
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: 10,
                transition: "all 0.15s ease",
                transform: isSelected ? "translateY(-6px)" : "none",
                touchAction: "manipulation",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span
                  style={{
                    padding: "3px 8px",
                    backgroundColor: isSelected ? C.gold : C.mahogany,
                    borderRadius: 2,
                  }}
                >
                  <Mono size={11} color={isSelected ? C.mahogany : C.ivoryText}>
                    STAGE {i + 2}
                  </Mono>
                </span>
                <Mono size={11} color={isSelected ? C.goldLight : isSwapTarget ? C.woodBrown : C.sepiaMuted}>
                  {isSelected ? "✦ SELECTED" : isSwapTarget ? "TAP TO SWAP ➔" : "TAP TO SELECT"}
                </Mono>
              </div>
              <Mono size={14} color={isSelected ? C.goldLight : C.woodBrown}>
                {card.date}
              </Mono>
              <Text size={14} weight={700} color={isSelected ? C.ivoryText : C.sepiaInk}>
                {card.title}
              </Text>
              <Text size={12} color={isSelected ? C.parchmentLight : C.sepiaInk} style={{ lineHeight: 1.5 }}>
                {card.description}
              </Text>
              <div style={{ marginTop: "auto" }}>
                <Mono size={11} color={isSelected ? C.goldLight : isSwapTarget ? C.goldShadow : C.sepiaMuted}>
                  {isSwapTarget ? "TAP HERE TO SWAP POSITION" : "TAP OR DRAG TO REORDER"}
                </Mono>
              </div>
            </div>
          );
        })}
      </div>

      {errorMsg && (
        <div style={{ padding: "8px 14px", backgroundColor: C.redWaxBg, border: `1px solid ${C.redWax}`, borderRadius: 3 }}>
          <Text size={12} color={C.redWax}>
            {errorMsg}
          </Text>
        </div>
      )}

      {/* Bottom Action Footer */}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 14 }}>
        <PixelButton variant="gold" onClick={handleVerify} style={{ padding: "10px 24px" }}>
          CONFIRM CHRONOLOGY ➔
        </PixelButton>
      </div>
    </div>
  );
}
