import React, { useState } from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { MessageSquare, ShieldAlert, Sparkles, User, ArrowRight } from "lucide-react";

export function DialogueOverlay({
  threatLevel,
  onAddThreat,
  onUnlockCodex,
  onProceedToPuzzle,
  onClose,
}: {
  threatLevel: number;
  onAddThreat: (amount: number) => void;
  onUnlockCodex: (id: string) => void;
  onProceedToPuzzle: () => void;
  onClose: () => void;
}) {
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [dialogueStage, setDialogueStage] = useState<"question" | "response">("question");
  const [feedback, setFeedback] = useState<string>("");

  const choices = [
    {
      id: 1,
      text: "Inquire into Governor-General Izquierdo's decree revoking arsenal worker exemptions.",
      type: "verified",
      response:
        "“Bless you for seeing the truth. The shipyard laborers were not plotting rebellion; they were robbed of their wages and forced into unpaid labor. The friars are manipulating Izquierdo to blame Father Burgos!”",
      threat: 0,
    },
    {
      id: 2,
      text: "Directly ask if Father Burgos keeps secret crates of rifles in the church cellar.",
      type: "caution",
      response:
        "“Hush! Are you a Spanish constable spy?! Father Burgos is a doctor of theology, not an insurgent general! Speaking such reckless slander in this plaza puts us both in peril!”",
      threat: 15,
    },
    {
      id: 3,
      text: "Ask about the fireworks seen over Sampaloc during the fiesta.",
      type: "neutral",
      response:
        "“The feast of the Virgin of Loreto had fireworks as always. But the panicked garrison in Cavite mistook the distant sparks for a general uprising signal!”",
      threat: 0,
    },
  ];

  const handleSelect = (idx: number) => {
    const choice = choices[idx];
    setSelectedChoice(idx);
    if (choice.threat > 0) {
      onAddThreat(choice.threat);
    }
    if (choice.type === "verified") {
      onUnlockCodex("cdx_gomburza");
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
            minWidth: 140,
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
            Sacristan Mateo
          </Text>
          <Mono size={11} color={C.sepiaMuted}>
            WITNESS • 1872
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
              “The official chronicles forwarded to Madrid are full of deceit. They claim Father Burgos commanded the soldiers at Fort San Felipe with rifles. You carry the field satchel of an archival researcher... what do you wish to verify?”
            </Text>
          ) : (
            <div>
              <Text size={14} color={C.sepiaInk} style={{ lineHeight: 1.6 }}>
                {feedback}
              </Text>
              {choices[selectedChoice!].threat > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
                  <ShieldAlert size={14} color={C.redWax} />
                  <Mono size={12} color={C.redWax}>
                    SUSPICION RAISED: +15% THREAT LEVEL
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${C.woodBrown}`, paddingBottom: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <MessageSquare size={14} color={C.goldLight} />
            <Mono size={12} color={C.goldLight}>
              DIALOGUE CHOICES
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
                }}
              >
                <span>{c.text}</span>
                <span style={{ fontSize: 11, color: c.type === "caution" ? C.redWax : C.goldLight, marginLeft: 12 }}>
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
