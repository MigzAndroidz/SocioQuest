import React, { useState } from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { CH1_CODEX_ENTRIES, type CodexEntry } from "../game/story";
import { BookOpen, CheckCircle, AlertTriangle, ArrowLeft } from "lucide-react";

export function HistoricalCodex({
  unlockedIds = [],
  initialTab = "verified",
  onClose,
}: {
  unlockedIds: string[];
  initialTab?: "verified" | "anomaly";
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"verified" | "anomaly">(initialTab);
  const [selectedEntryId, setSelectedEntryId] = useState<string>(
    initialTab === "anomaly" ? "cdx_anom_cavite" : "cdx_mutiny"
  );

  const entries = CH1_CODEX_ENTRIES.filter((e) => e.category === activeTab);
  const selectedEntry =
    CH1_CODEX_ENTRIES.find((e) => e.id === selectedEntryId) ?? entries[0];

  return (
    <div
      style={{
        width: 1280,
        height: 720,
        backgroundColor: C.nearBlack,
        background: `radial-gradient(circle at 50% 50%, ${C.capizNavy} 0%, ${C.capizNavyDark} 65%, ${C.mahogany} 100%)`,
        padding: "24px 36px",
        display: "flex",
        flexDirection: "column",
        gap: 16,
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
          <BookOpen size={18} color={C.gold} />
          <Header size={18} color={C.gold}>
            HISTORICAL CODEX: PHILIPPINE REVOLUTIONARY ARCHIVES
          </Header>
        </div>

        <PixelButton variant="mahogany" onClick={onClose} icon={<ArrowLeft size={16} />}>
          CLOSE DOSSIER
        </PixelButton>
      </div>

      {/* Main Leather-Bound Dossier Frame (Two Column Layout) */}
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: 20,
          minHeight: 0,
        }}
      >
        {/* Left Column: Category Ribbon Tabs & Entry List */}
        <div
          style={{
            flex: "0 0 380px",
            backgroundColor: C.woodDark,
            borderRadius: 4,
            ...rpgBorder(false, 3),
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {/* Ribbon Tabs: Verified vs Anomaly */}
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => {
                setActiveTab("verified");
                setSelectedEntryId("cdx_mutiny");
              }}
              style={{
                flex: 1,
                minHeight: 44,
                padding: "10px 12px",
                backgroundColor: activeTab === "verified" ? C.greenArchival : C.mahogany,
                color: activeTab === "verified" ? "#FFFFFF" : C.ivoryText,
                border: `2px solid ${activeTab === "verified" ? C.greenArchival : C.nearBlack}`,
                borderRadius: 3,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                fontSize: 11,
                fontWeight: 600,
                touchAction: "manipulation",
              }}
            >
              <CheckCircle size={15} />
              VERIFIED FACTS (3)
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("anomaly");
                setSelectedEntryId("cdx_anomaly_burgos");
              }}
              style={{
                flex: 1,
                minHeight: 44,
                padding: "10px 12px",
                backgroundColor: activeTab === "anomaly" ? C.redWax : C.mahogany,
                color: activeTab === "anomaly" ? "#FFFFFF" : C.ivoryText,
                border: `2px solid ${activeTab === "anomaly" ? C.redWax : C.nearBlack}`,
                borderRadius: 3,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                fontSize: 11,
                fontWeight: 600,
                touchAction: "manipulation",
              }}
            >
              <AlertTriangle size={15} />
              ANOMALY NOTES (2)
            </button>
          </div>

          {/* Entries Stack */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              overflowY: "auto",
              WebkitOverflowScrolling: "touch",
              touchAction: "pan-y",
            }}
          >
            {entries.map((entry) => {
              const isSelected = selectedEntry?.id === entry.id;
              const isUnlocked = unlockedIds.includes(entry.id);

              return (
                <div
                  key={entry.id}
                  onClick={() => setSelectedEntryId(entry.id)}
                  style={{
                    padding: "12px 14px",
                    backgroundColor: isSelected ? C.goldShadow : C.mahogany92,
                    ...rpgBorder(isSelected, 3),
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <Mono size={11} color={isSelected ? C.ivoryText : C.goldLight}>
                      {entry.date}
                    </Mono>
                    {entry.category === "verified" ? (
                      <CheckCircle size={13} color={isSelected ? C.ivoryText : C.greenArchival} />
                    ) : (
                      <AlertTriangle size={13} color={isSelected ? C.ivoryText : C.redWax} />
                    )}
                  </div>
                  <Text size={13} weight={700} color={isSelected ? "#FFFFFF" : C.ivoryText}>
                    {entry.title}
                  </Text>
                  <Text size={11} color={isSelected ? C.parchmentLight : C.sepiaMuted}>
                    {entry.subtitle}
                  </Text>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Warm Parchment Reading Sheet */}
        <div
          style={{
            flex: 1,
            backgroundColor: C.parchment,
            borderRadius: 4,
            border: `2px solid ${C.nearBlack}`,
            boxShadow: `inset 0 0 16px rgba(81, 54, 41, 0.35), 0 3px 0 0 ${C.nearBlack}`,
            padding: 28,
            display: "flex",
            flexDirection: "column",
            gap: 16,
            overflowY: "auto",
          }}
        >
          {selectedEntry ? (
            <>
              <div style={{ borderBottom: `2px solid ${C.sepiaMuted}`, paddingBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span
                    style={{
                      padding: "2px 8px",
                      backgroundColor: selectedEntry.category === "verified" ? C.greenArchival : C.redWax,
                      borderRadius: 2,
                    }}
                  >
                    <Mono size={11} color="#FFFFFF">
                      {selectedEntry.category === "verified" ? "PRIMARY HISTORICAL RECORD" : "PURGED DISINFORMATION"}
                    </Mono>
                  </span>
                  <Mono size={12} color={C.woodBrown}>
                    {selectedEntry.date}
                  </Mono>
                </div>
                <Header size={24} color={C.sepiaInk}>
                  {selectedEntry.title}
                </Header>
                <Text size={13} color={C.sepiaMuted} style={{ fontStyle: "italic" }}>
                  {selectedEntry.subtitle}
                </Text>
              </div>

              {/* Body Paragraphs */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {selectedEntry.body.map((p, idx) => (
                  <Text key={idx} size={14} color={C.sepiaInk} style={{ lineHeight: 1.7 }}>
                    {p}
                  </Text>
                ))}
              </div>

              {/* Primary Source Citation Stamp */}
              <div
                style={{
                  marginTop: "auto",
                  padding: "10px 14px",
                  backgroundColor: C.parchmentLight,
                  border: `1px solid ${C.woodBrown}`,
                  borderRadius: 3,
                }}
              >
                <Mono size={11} color={C.woodBrown}>
                  ARCHIVAL CITATION:
                </Mono>
                <Text size={11} color={C.sepiaInk} style={{ display: "block", marginTop: 2 }}>
                  {selectedEntry.citation}
                </Text>
              </div>
            </>
          ) : (
            <div style={{ margin: "auto" }}>
              <Text size={14} color={C.sepiaMuted}>
                Select an entry from the dossier on the left to read archival details.
              </Text>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
