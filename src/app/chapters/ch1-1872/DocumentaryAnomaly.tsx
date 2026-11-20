import React, { useState } from "react";
import { C, rpgBorder } from "../../game/palette";
import { Header, Text, Mono, PixelButton } from "../../components/Pixel";
import { CH1_EVIDENCE_CARDS, type EvidenceCard, type AnomalySlot } from "../../game/story";
import { AlertTriangle, CheckCircle, RotateCcw, ArrowRight, ShieldAlert } from "lucide-react";

export function DocumentaryAnomaly({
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
  // Slots state
  const [slots, setSlots] = useState<{
    location: EvidenceCard | null;
    date: EvidenceCard | null;
    figures: EvidenceCard | null;
  }>({
    location: null,
    date: null,
    figures: null,
  });

  const [selectedCard, setSelectedCard] = useState<EvidenceCard | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [purgedCorruptions, setPurgedCorruptions] = useState(false);

  // Evidence pool
  const [pool, setPool] = useState<EvidenceCard[]>(CH1_EVIDENCE_CARDS);

  const handleCardClick = (card: EvidenceCard) => {
    setSelectedCard(card);
    setErrorMsg(null);
  };

  const handleSlotClick = (slotKey: AnomalySlot) => {
    if (!selectedCard) {
      // If clicking already placed card, remove it to pool
      if (slots[slotKey]) {
        const removed = slots[slotKey]!;
        setSlots((s) => ({ ...s, [slotKey]: null }));
        setPool((p) => [...p, removed]);
      }
      return;
    }

    if (selectedCard.slot !== slotKey) {
      setErrorMsg(`This evidence does not match the ${slotKey.toUpperCase()} category.`);
      return;
    }

    // Place card
    const existing = slots[slotKey];
    setSlots((s) => ({ ...s, [slotKey]: selectedCard }));
    setPool((p) => {
      const next = p.filter((c) => c.id !== selectedCard.id);
      return existing ? [...next, existing] : next;
    });
    setSelectedCard(null);
    setErrorMsg(null);
  };

  const handlePurgeAnomaly = () => {
    setPurgedCorruptions(true);
  };

  const handleVerify = () => {
    const { location, date, figures } = slots;
    if (!location || !date || !figures) {
      setErrorMsg("Fill all three dossier slots before submitting verification.");
      return;
    }

    if (location.correct && date.correct && figures.correct) {
      onSuccess();
    } else {
      setErrorMsg("Falsified evidence detected! Threat Level increased by 15%.");
      onAddThreat(15);
    }
  };

  return (
    <div
      style={{
        width: 1280,
        height: 720,
        backgroundColor: C.woodDark,
        padding: "24px 32px",
        display: "flex",
        flexDirection: "column",
        gap: 16,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Top Header Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 16px",
          backgroundColor: C.mahogany92,
          ...rpgBorder(false, 3),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Header size={18} color={C.gold}>
            DOCUMENTARY ANOMALY: RESTORE THE 1872 CAVITE REPORT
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

      {/* Main Investigation Desk (Dual Column) */}
      <div style={{ flex: 1, display: "flex", gap: 24, minHeight: 0 }}>
        {/* Left Column: Official Izquierdo Decree Frame */}
        <div
          style={{
            flex: "1 1 50%",
            backgroundColor: C.parchment,
            padding: 20,
            borderRadius: 4,
            border: `2px solid ${C.nearBlack}`,
            boxShadow: `inset 0 1px 0 0 #FFFFFF, 0 3px 0 0 ${C.nearBlack}`,
            display: "flex",
            flexDirection: "column",
            gap: 12,
            overflowY: "auto",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `2px solid ${C.sepiaMuted}`, paddingBottom: 6 }}>
            <Text size={13} weight={700} color={C.woodBrown}>
              ARCHIVAL EVIDENCE: GOVERNOR-GENERAL DECREE (1872)
            </Text>
            <Mono size={12} color={C.sepiaMuted}>
              CONFIDENTIAL
            </Mono>
          </div>

          <Text size={13} color={C.sepiaInk} style={{ lineHeight: 1.6 }}>
            “Whereas native workers of the naval artillery arsenal have enjoyed exemption from tax tribute and forty days of forced labor polo y servicio, said privileges are hereby revoked effective this month. Any refusal to labor shall be treated as mutinous insubordination against the Crown.”
          </Text>

          {/* Corrupted Section with Red Highlight */}
          <div
            style={{
              padding: 12,
              backgroundColor: purgedCorruptions ? C.greenArchivalBg : C.redWaxBg,
              border: `2px solid ${purgedCorruptions ? C.greenArchival : C.redWax}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <AlertTriangle size={14} color={purgedCorruptions ? C.greenArchival : C.redWax} />
              <Text size={11} weight={700} color={purgedCorruptions ? C.greenArchival : C.redWax}>
                {purgedCorruptions ? "CORRUPTED SENTENCE PURGED" : "DETECTED HISTORICAL CORRUPTION"}
              </Text>
            </div>
            <Text size={12} color={C.sepiaInk} style={{ fontStyle: "italic" }}>
              {purgedCorruptions
                ? "“The laborers of Cavite mutinied under Sgt. La Madrid following wage cuts; secular clergy held no command over the armory.”"
                : "“...and Father Jose Burgos personally coordinated the armed vanguard to seize the Intramuros capital with concealed rifles.”"}
            </Text>
            {!purgedCorruptions && (
              <div style={{ alignSelf: "flex-end" }}>
                <PixelButton variant="gold" onClick={handlePurgeAnomaly} style={{ fontSize: 11, padding: "4px 10px" }}>
                  PURGE ANOMALY
                </PixelButton>
              </div>
            )}
          </div>

          {/* Dossier Correction Slots */}
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Text size={12} weight={700} color={C.woodBrown}>
                RESTORATION DOSSIER SLOTS (TAP EVIDENCE TO SLOT):
              </Text>
              {selectedCard && (
                <Mono size={11} color={C.gold}>
                  TAP MATCHING HIGHLIGHTED SLOT ➔
                </Mono>
              )}
            </div>

            {(["location", "date", "figures"] as AnomalySlot[]).map((slotKey) => {
              const card = slots[slotKey];
              const isMatchForSelected = selectedCard && selectedCard.slot === slotKey;

              return (
                <div
                  key={slotKey}
                  onClick={() => handleSlotClick(slotKey)}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const cardId = e.dataTransfer.getData("text/plain");
                    const droppedCard = pool.find((c) => c.id === cardId);
                    if (droppedCard) {
                      if (droppedCard.slot === slotKey) {
                        const existing = slots[slotKey];
                        setSlots((s) => ({ ...s, [slotKey]: droppedCard }));
                        setPool((p) => {
                          const next = p.filter((c) => c.id !== droppedCard.id);
                          return existing ? [...next, existing] : next;
                        });
                        setSelectedCard(null);
                        setErrorMsg(null);
                      } else {
                        setErrorMsg(`This evidence does not match the ${slotKey.toUpperCase()} category.`);
                      }
                    }
                  }}
                  style={{
                    minHeight: 52,
                    padding: "10px 14px",
                    backgroundColor: isMatchForSelected
                      ? "rgba(244, 179, 35, 0.22)"
                      : card
                      ? card.correct
                        ? C.greenArchivalBg
                        : C.redWaxBg
                      : C.parchmentLight,
                    border: isMatchForSelected
                      ? `2px dashed ${C.gold}`
                      : `2px dashed ${card ? (card.correct ? C.greenArchival : C.redWax) : C.woodBrown}`,
                    boxShadow: isMatchForSelected ? `0 0 10px rgba(244, 179, 35, 0.5)` : "none",
                    borderRadius: 3,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    transition: "all 0.15s ease",
                    touchAction: "manipulation",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        backgroundColor: isMatchForSelected ? C.gold : C.mahogany,
                        color: isMatchForSelected ? C.mahogany : C.goldLight,
                        borderRadius: 2,
                        fontSize: 11,
                        fontFamily: "monospace",
                        fontWeight: "bold",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {slotKey === "figures" ? "KEY FIGURES" : slotKey.toUpperCase()}
                    </span>
                    <Text
                      size={12}
                      weight={600}
                      color={
                        card
                          ? card.correct
                            ? C.greenArchival
                            : C.redWax
                          : isMatchForSelected
                          ? C.goldShadow
                          : C.sepiaMuted
                      }
                    >
                      {card
                        ? card.text
                        : isMatchForSelected
                        ? "Tap here to slot selected evidence ➔"
                        : "Empty slot — Tap matching card to assign"}
                    </Text>
                  </div>
                  {card ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <CheckCircle size={15} color={card.correct ? C.greenArchival : C.redWax} />
                      <Mono size={10} color={C.sepiaMuted}>
                        (Tap to Remove)
                      </Mono>
                    </div>
                  ) : isMatchForSelected ? (
                    <span style={{ fontSize: 11, color: C.goldShadow, fontWeight: "bold" }}>✦ PLACE</span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Evidence Card Pool */}
        <div
          style={{
            flex: "1 1 50%",
            backgroundColor: C.mahogany92,
            padding: 20,
            borderRadius: 4,
            ...rpgBorder(false, 4),
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `2px solid ${C.woodBrown}`, paddingBottom: 6 }}>
            <Text size={13} weight={700} color={C.goldLight}>
              AVAILABLE EVIDENCE CARDS ({pool.length} UNASSIGNED)
            </Text>
            {selectedCard && (
              <Mono size={12} color={C.gold}>
                SELECTED: {selectedCard.slot.toUpperCase()}
              </Mono>
            )}
          </div>

          {/* Cards Grid */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto" }}>
            {pool.map((card) => {
              const isSelected = selectedCard?.id === card.id;
              return (
                <div
                  key={card.id}
                  draggable={true}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", card.id);
                    setSelectedCard(card);
                  }}
                  onClick={() => handleCardClick(card)}
                  style={{
                    minHeight: 56,
                    padding: "12px 16px",
                    backgroundColor: isSelected ? C.goldShadow : C.parchment,
                    color: C.sepiaInk,
                    borderRadius: 3,
                    border: `2px solid ${isSelected ? C.gold : C.nearBlack}`,
                    boxShadow: isSelected
                      ? `0 0 0 3px ${C.goldLight}, 0 4px 12px rgba(244,179,35,0.4)`
                      : `0 2px 0 0 ${C.nearBlack}`,
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                    transform: isSelected ? "scale(1.01)" : "none",
                    transition: "all 0.15s ease",
                    touchAction: "manipulation",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      style={{
                        padding: "2px 7px",
                        backgroundColor: isSelected ? C.gold : C.woodDark,
                        color: isSelected ? C.mahogany : C.goldLight,
                        borderRadius: 2,
                        fontSize: 10,
                        fontFamily: "monospace",
                        fontWeight: "bold",
                        letterSpacing: "0.05em",
                      }}
                    >
                      CATEGORY: {card.slot === "figures" ? "KEY FIGURES" : card.slot.toUpperCase()}
                    </span>
                    {isSelected && (
                      <span style={{ fontSize: 10, color: C.goldLight, fontWeight: "bold" }}>
                        ✦ SELECTED — TAP MATCHING SLOT
                      </span>
                    )}
                  </div>
                  <Text size={13} weight={600} color={isSelected ? C.ivoryText : C.sepiaInk}>
                    {card.text}
                  </Text>
                  <Text size={10} color={isSelected ? C.parchmentLight : C.sepiaMuted}>
                    Citation: {card.citation}
                  </Text>
                </div>
              );
            })}
          </div>

          {errorMsg && (
            <div style={{ padding: "6px 12px", backgroundColor: C.redWaxBg, border: `1px solid ${C.redWax}`, borderRadius: 3 }}>
              <Text size={11} color={C.redWax}>
                {errorMsg}
              </Text>
            </div>
          )}

          {/* Bottom Action Footer */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: "auto" }}>
            <PixelButton
              variant="wood"
              onClick={() => {
                setSlots({ location: null, date: null, figures: null });
                setPool(CH1_EVIDENCE_CARDS);
                setSelectedCard(null);
                setErrorMsg(null);
              }}
              icon={<RotateCcw size={14} />}
            >
              RESET SLOTS
            </PixelButton>

            <PixelButton variant="gold" onClick={handleVerify} icon={<ArrowRight size={14} />}>
              VERIFY &amp; RESTORE RECORD
            </PixelButton>
          </div>
        </div>
      </div>
    </div>
  );
}
