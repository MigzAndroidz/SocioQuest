import React, { useState } from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { MessageSquare, ShieldAlert, Sparkles, User, ArrowRight } from "lucide-react";
import { getChapterStory, type ChapterId } from "../game/story";

export function DialogueOverlay({
  chapterId = 1,
  threatLevel,
  onAddThreat,
  onUnlockCodex,
  onProceedToPuzzle,
  onClose,
}: {
  chapterId?: ChapterId;
  threatLevel: number;
  onAddThreat: (amount: number) => void;
  onUnlockCodex: (id: string) => void;
  onProceedToPuzzle: () => void;
  onClose: () => void;
}) {
  const story = getChapterStory(chapterId);
  const witness = story.witness;
  const choices = witness.choices;

  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [dialogueStage, setDialogueStage] = useState<"question" | "response">("question");
  const [feedback, setFeedback] = useState<string>("");

  const handleSelect = (idx: number) => {
    const choice = choices[idx];
    setSelectedChoice(idx);
    if (choice.threat > 0) {
      onAddThreat(choice.threat);
    }
    if (choice.unlocksCodexId) {
      onUnlockCodex(choice.unlocksCodexId);
    }
    setFeedback(choice.response);
    setDialogueStage("response");
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "rgba(18, 35, 62, 0.72)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        padding: "36px 48px",
        zIndex: 60,
      }}
    >
      {/* Speaker Avatar & In-World Parchment Speech Bubble */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, marginBottom: 20 }}>
        {/* Speaker Card */}
        <div
          style={{
            backgroundColor: C.mahogany92,
            padding: "12px 16px",
            ...rpgBorder(true, 4),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
            minWidth: 150,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              backgroundColor: C.woodDark,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: `2px solid ${C.gold}`,
            }}
          >
            <User size={30} color={C.goldLight} />
          </div>
          <Text size={13} weight={700} color={C.gold}>
            {witness.name}
          </Text>
          <Mono size={11} color={C.sepiaMuted}>
            {witness.title.toUpperCase()} • {witness.era}
          </Mono>
        </div>

        {/* Speech Bubble Container */}
        <div
          style={{
            flex: 1,
            backgroundColor: C.parchment,
            padding: "18px 24px",
            borderRadius: 4,
            border: `2px solid ${C.nearBlack}`,
            boxShadow: `0 6px 20px rgba(0,0,0,0.7), inset 0 1px 0 0 #FFFFFF`,
            position: "relative",
          }}
        >
          {dialogueStage === "question" ? (
            <Text size={14} color={C.sepiaInk} style={{ lineHeight: 1.6 }}>
              {witness.prompt}
            </Text>
          ) : (
            <div>
              <Text size={14} color={C.sepiaInk} style={{ lineHeight: 1.6 }}>
                {feedback}
              </Text>
              {selectedChoice !== null && choices[selectedChoice].threat > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
                  <ShieldAlert size={14} color={C.redWax} />
                  <Mono size={12} color={C.redWax}>
                    SUSPICION RAISED: +{choices[selectedChoice].threat}% THREAT LEVEL
                  </Mono>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Choices Modal */}
      <div
        style={{
          backgroundColor: C.mahogany92,
          padding: "16px 22px",
          ...rpgBorder(false, 4),
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: `1px solid ${C.woodBrown}`,
            paddingBottom: 6,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <MessageSquare size={14} color={C.goldLight} />
            <Mono size={12} color={C.goldLight}>
              DIALOGUE CHOICES • CHAPTER {chapterId}
            </Mono>
          </div>
          <Mono size={11} color={C.sepiaMuted}>
            CURRENT THREAT: {threatLevel}%
          </Mono>
        </div>

        {dialogueStage === "question" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {choices.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelect(i)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 14px",
                  backgroundColor: C.woodDark,
                  color: C.ivoryText,
                  ...rpgBorder(false, 3),
                  cursor: "pointer",
                  textAlign: "left",
                  fontSize: 13,
                  transition: "background-color 0.15s ease",
                  touchAction: "manipulation",
                }}
              >
                <span>{c.text}</span>
                <span
                  style={{
                    fontSize: 11,
                    color: c.type === "caution" ? C.redWax : C.goldLight,
                    marginLeft: 12,
                    whiteSpace: "nowrap",
                  }}
                >
                  {c.type === "caution" ? "(Risk)" : "(Inquire)"}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 4 }}>
            <PixelButton variant="wood" onClick={onClose}>
              RESUME PATROL
            </PixelButton>
            <PixelButton variant="gold" onClick={onProceedToPuzzle} icon={<ArrowRight size={15} />}>
              INVESTIGATE CORRUPTED REPORT ➔
            </PixelButton>
          </div>
        )}
      </div>
    </div>
  );
}
