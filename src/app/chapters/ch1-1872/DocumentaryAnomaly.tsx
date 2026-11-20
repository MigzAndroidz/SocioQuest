import React, { useState, useEffect } from "react";
import { C, rpgBorder } from "../../game/palette";
import { Header, Text, Mono, PixelButton } from "../../components/Pixel";
import { getChapterStory, type EvidenceCard, type AnomalySlot, type ChapterId } from "../../game/story";
import { AlertTriangle, CheckCircle, RotateCcw, ArrowRight, ShieldAlert } from "lucide-react";

const CHAPTER_ARCHIVAL_SNIPPETS: Record<
  ChapterId,
  {
    header: string;
    officialText: string;
    corruptedText: string;
    purgedText: string;
  }
> = {
  1: {
    header: "ARCHIVAL EVIDENCE: GOVERNOR-GENERAL DECREE (1872)",
    officialText:
      "“Whereas native workers of the naval artillery arsenal have enjoyed exemption from tax tribute and forty days of forced labor polo y servicio, said privileges are hereby revoked effective this month. Any refusal to labor shall be treated as mutinous insubordination against the Crown.”",
    corruptedText:
      "“...and Father Jose Burgos personally coordinated the armed vanguard to seize the Intramuros capital with concealed rifles.”",
    purgedText:
      "“The laborers of Cavite mutinied under Sgt. La Madrid following wage cuts; secular clergy held no command over the armory.”",
  },
  2: {
    header: "ARCHIVAL EVIDENCE: LA SOLIDARIDAD EDITORIAL PROSPECTUS (1889)",
    officialText:
      "“To our readers: We frankly announce our modest program. Modest, yes, but firm. To combat reaction, to stop any step backward, to applaud and accept every liberal idea, to defend all progress; in a word: to be one more propagandist of democratic ideals.”",
    corruptedText:
      "“...and the editors of La Solidaridad in Barcelona are actively stockpiling Mauser rifles to launch a sudden armed revolt.”",
    purgedText:
      "“La Solidaridad advocates peaceful assimilation, parliamentary representation in the Spanish Cortes, and legal equality before the law.”",
  },
  3: {
    header: "ARCHIVAL EVIDENCE: KARTILYA NG KATIPUNAN PREAMBLE (1896)",
    officialText:
      "“Sa may nasang makisanib sa katipunang ito: Ang buhay na hindi ginugugol sa isang malaki at banal na kadahilanan ay kahoy na walang lilim, kundi damong makamandag. Ang kabanalan ay ang pagkakawanggawa, ang pag-ibig sa kapwa at ang isukat ang bawat kilos, gawa't pangungusap sa talagang Katuwiran.”",
    corruptedText:
      "“...the secret assembly in Tondo consists of unorganized highway bandits intent on plunder, marching under an unauthorized foreign tricolor.”",
    purgedText:
      "“The Katipunan is bound by Jacinto's Kartilya in moral honor and mutual protection, fighting for total liberation under their sacred red banner.”",
  },
  4: {
    header: "ARCHIVAL EVIDENCE: ACTA DE LA PROCLAMACIÓN (1898)",
    officialText:
      "“En el pueblo de Cavite-Viejo, en este día doce de Junio de mil ochocientos noventa y ocho: ante mí, Don Ambrosio Rianzares Bautista... proclamamos y solemnemente declaramos que los habitantes de estas Islas Filipinas son libres e independientes de la Corona de España.”",
    corruptedText:
      "“...proclaiming a provisional protectorate inside Barasoain Church with musical lyrics sung to the national anthem.”",
    purgedText:
      "“Solemnly proclaiming sovereign independence from the ancestral window of Kawit, Cavite, with Julian Felipe's instrumental march played as the national flag was raised.”",
  },
};

export function DocumentaryAnomaly({
  chapterId = 1,
  threatLevel,
  onAddThreat,
  onSuccess,
  onCancel,
}: {
  chapterId?: ChapterId;
  threatLevel: number;
  onAddThreat: (amount: number) => void;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const story = getChapterStory(chapterId);
  const snippet = CHAPTER_ARCHIVAL_SNIPPETS[chapterId] || CHAPTER_ARCHIVAL_SNIPPETS[1];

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

  // Evidence pool initialized from chapter story
  const [pool, setPool] = useState<EvidenceCard[]>(story.evidenceCards);

  // Reset when chapter changes
  useEffect(() => {
    setSlots({ location: null, date: null, figures: null });
    setPool(story.evidenceCards);
    setSelectedCard(null);
    setErrorMsg(null);
    setPurgedCorruptions(false);
  }, [chapterId, story]);

  const handleCardClick = (card: EvidenceCard) => {
    setSelectedCard(card);
    setErrorMsg(null);
  };

  const handleSlotClick = (slotKey: AnomalySlot) => {
    if (!selectedCard) {
      // If clicking already placed card, remove it back to pool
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
        padding: "20px 28px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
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
          <Header size={16} color={C.gold}>
            DOCUMENTARY ANOMALY • CHAPTER {chapterId}: {story.documentTitle}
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
      <div style={{ flex: 1, display: "flex", gap: 20, minHeight: 0 }}>
        {/* Left Column: Official Decree & Dossier Slots */}
        <div
          style={{
            flex: "1 1 50%",
            backgroundColor: C.parchment,
            padding: 18,
            borderRadius: 4,
            border: `2px solid ${C.nearBlack}`,
            boxShadow: `inset 0 1px 0 0 #FFFFFF, 0 3px 0 0 ${C.nearBlack}`,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            overflowY: "auto",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `2px solid ${C.sepiaMuted}`,
              paddingBottom: 6,
            }}
          >
            <Text size={12} weight={700} color={C.woodBrown}>
              {snippet.header}
            </Text>
            <Mono size={11} color={C.sepiaMuted}>
              CONFIDENTIAL • {story.era}
            </Mono>
          </div>

          <Text size={12} color={C.sepiaInk} style={{ lineHeight: 1.55 }}>
            {snippet.officialText}
          </Text>

          {/* Corrupted Section with Red Highlight */}
          <div
            style={{
              padding: 10,
              backgroundColor: purgedCorruptions ? C.greenArchivalBg : C.redWaxBg,
              border: `2px solid ${purgedCorruptions ? C.greenArchival : C.redWax}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <AlertTriangle size={13} color={purgedCorruptions ? C.greenArchival : C.redWax} />
              <Text size={11} weight={700} color={purgedCorruptions ? C.greenArchival : C.redWax}>
                {purgedCorruptions ? "CORRUPTED SENTENCE PURGED" : "DETECTED HISTORICAL CORRUPTION"}
              </Text>
            </div>
            <Text size={11} color={C.sepiaInk} style={{ fontStyle: "italic", lineHeight: 1.4 }}>
              {purgedCorruptions ? snippet.purgedText : snippet.corruptedText}
            </Text>
            {!purgedCorruptions && (
              <div style={{ alignSelf: "flex-end" }}>
                <PixelButton
                  variant="gold"
                  onClick={handlePurgeAnomaly}
                  style={{ fontSize: 10, padding: "3px 8px" }}
                >
                  PURGE ANOMALY
                </PixelButton>
              </div>
            )}
          </div>

          {/* Dossier Correction Slots */}
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Text size={11} weight={700} color={C.woodBrown}>
                RESTORATION DOSSIER SLOTS (TAP EVIDENCE TO SLOT):
              </Text>
              {selectedCard && (
                <Mono size={10} color={C.gold}>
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
                    minHeight: 48,
                    padding: "8px 12px",
                    backgroundColor: isMatchForSelected
                      ? "rgba(244, 179, 35, 0.22)"
                      : card
                      ? card.correct
                        ? C.greenArchivalBg
                        : C.redWaxBg
                      : C.parchmentLight,
                    border: isMatchForSelected
                      ? `2px dashed ${C.gold}`
                      : `2px dashed ${
                          card ? (card.correct ? C.greenArchival : C.redWax) : C.woodBrown
                        }`,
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
                        padding: "2px 7px",
                        backgroundColor: isMatchForSelected ? C.gold : C.mahogany,
                        color: isMatchForSelected ? C.mahogany : C.goldLight,
                        borderRadius: 2,
                        fontSize: 10,
                        fontFamily: "monospace",
                        fontWeight: "bold",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {slotKey === "figures" ? "KEY FIGURES" : slotKey.toUpperCase()}
                    </span>
                    <Text
                      size={11}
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
                      <CheckCircle size={14} color={card.correct ? C.greenArchival : C.redWax} />
                      <Mono size={9} color={C.sepiaMuted}>
                        (Tap to Remove)
                      </Mono>
                    </div>
                  ) : isMatchForSelected ? (
                    <span style={{ fontSize: 10, color: C.goldShadow, fontWeight: "bold" }}>
                      ✦ PLACE
                    </span>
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
            padding: 18,
            borderRadius: 4,
            ...rpgBorder(false, 4),
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `2px solid ${C.woodBrown}`,
              paddingBottom: 6,
            }}
          >
            <Text size={12} weight={700} color={C.goldLight}>
              AVAILABLE EVIDENCE CARDS ({pool.length} UNASSIGNED)
            </Text>
            {selectedCard && (
              <Mono size={11} color={C.gold}>
                SELECTED: {selectedCard.slot.toUpperCase()}
              </Mono>
            )}
          </div>

          {/* Cards Grid */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              overflowY: "auto",
            }}
          >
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
                    minHeight: 52,
                    padding: "10px 14px",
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
                    gap: 4,
                    transform: isSelected ? "scale(1.01)" : "none",
                    transition: "all 0.15s ease",
                    touchAction: "manipulation",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      style={{
                        padding: "1px 6px",
                        backgroundColor: isSelected ? C.gold : C.woodDark,
                        color: isSelected ? C.mahogany : C.goldLight,
                        borderRadius: 2,
                        fontSize: 9,
                        fontFamily: "monospace",
                        fontWeight: "bold",
                        letterSpacing: "0.05em",
                      }}
                    >
                      CATEGORY: {card.slot === "figures" ? "KEY FIGURES" : card.slot.toUpperCase()}
                    </span>
                    {isSelected && (
                      <span style={{ fontSize: 9, color: C.goldLight, fontWeight: "bold" }}>
                        ✦ SELECTED — TAP MATCHING SLOT
                      </span>
                    )}
                  </div>
                  <Text size={12} weight={600} color={isSelected ? C.ivoryText : C.sepiaInk}>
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
            <div
              style={{
                padding: "6px 12px",
                backgroundColor: C.redWaxBg,
                border: `1px solid ${C.redWax}`,
                borderRadius: 3,
              }}
            >
              <Text size={11} color={C.redWax}>
                {errorMsg}
              </Text>
            </div>
          )}

          {/* Bottom Action Footer */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: "auto" }}>
            <PixelButton
              variant="wood"
              onClick={() => {
                setSlots({ location: null, date: null, figures: null });
                setPool(story.evidenceCards);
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
