import React, { useState } from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { ALL_CODEX_ENTRIES, type CodexEntry, type ChapterId } from "../game/story";
import { BookOpen, CheckCircle, AlertTriangle, ArrowLeft, Filter } from "lucide-react";

export function HistoricalCodex({
  unlockedIds = [],
  initialTab = "verified",
  initialChapter = "all",
  onClose,
}: {
  unlockedIds: string[];
  initialTab?: "verified" | "anomaly";
  initialChapter?: ChapterId | "all";
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"verified" | "anomaly">(initialTab);
  const [chapterFilter, setChapterFilter] = useState<ChapterId | "all">(initialChapter);

  // Filter entries based on active category and chapter filter
  const entriesInTab = ALL_CODEX_ENTRIES.filter((e) => e.category === activeTab);
  const filteredEntries = entriesInTab.filter(
    (e) => chapterFilter === "all" || e.chapter === chapterFilter
  );

  const [selectedEntryId, setSelectedEntryId] = useState<string>(
    filteredEntries[0]?.id || (activeTab === "verified" ? "cdx_mutiny" : "cdx_anomaly_burgos")
  );

  const selectedEntry =
    ALL_CODEX_ENTRIES.find((e) => e.id === selectedEntryId) ?? filteredEntries[0] ?? ALL_CODEX_ENTRIES[0];

  const totalVerified = ALL_CODEX_ENTRIES.filter((e) => e.category === "verified").length;
  const totalAnomaly = ALL_CODEX_ENTRIES.filter((e) => e.category === "anomaly").length;

  return (
    <div
      style={{
        width: 1280,
        height: 720,
        backgroundColor: C.nearBlack,
        background: `radial-gradient(circle at 50% 50%, ${C.capizNavy} 0%, ${C.capizNavyDark} 65%, ${C.mahogany} 100%)`,
        padding: "20px 32px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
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
            HISTORICAL CODEX: PHILIPPINE REVOLUTIONARY ARCHIVES (1872–1898)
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
        {/* Left Column: Category Ribbon Tabs, Chapter Filter & Entry List */}
        <div
          style={{
            flex: "0 0 400px",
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
                const first = ALL_CODEX_ENTRIES.find(
                  (e) => e.category === "verified" && (chapterFilter === "all" || e.chapter === chapterFilter)
                );
                if (first) setSelectedEntryId(first.id);
              }}
              style={{
                flex: 1,
                minHeight: 44,
                padding: "8px 10px",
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
              VERIFIED FACTS ({totalVerified})
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("anomaly");
                const first = ALL_CODEX_ENTRIES.find(
                  (e) => e.category === "anomaly" && (chapterFilter === "all" || e.chapter === chapterFilter)
                );
                if (first) setSelectedEntryId(first.id);
              }}
              style={{
                flex: 1,
                minHeight: 44,
                padding: "8px 10px",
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
              ANOMALY NOTES ({totalAnomaly})
            </button>
          </div>

          {/* Chapter Filter Ribbon */}
          <div style={{ display: "flex", gap: 4, padding: "4px", backgroundColor: C.mahogany92, borderRadius: 3 }}>
            {(["all", 1, 2, 3, 4] as (ChapterId | "all")[]).map((ch) => {
              const isSelected = chapterFilter === ch;
              const label = ch === "all" ? "ALL" : `CH ${ch}`;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setChapterFilter(ch);
                    const match = ALL_CODEX_ENTRIES.find(
                      (e) => e.category === activeTab && (ch === "all" || e.chapter === ch)
                    );
                    if (match) setSelectedEntryId(match.id);
                  }}
                  style={{
                    flex: 1,
                    padding: "4px 6px",
                    backgroundColor: isSelected ? C.gold : "transparent",
                    color: isSelected ? C.mahogany : C.ivoryText,
                    border: "none",
                    borderRadius: 2,
                    cursor: "pointer",
                    fontSize: 10,
                    fontFamily: "monospace",
                    fontWeight: isSelected ? "bold" : "normal",
                    touchAction: "manipulation",
                  }}
                >
                  {label}
                </button>
              );
            })}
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
            {filteredEntries.map((entry) => {
              const isSelected = selectedEntry?.id === entry.id;

              return (
                <div
                  key={entry.id}
                  onClick={() => setSelectedEntryId(entry.id)}
                  style={{
                    padding: "10px 12px",
                    backgroundColor: isSelected ? C.goldShadow : C.mahogany92,
                    ...rpgBorder(isSelected, 3),
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: 3,
                    transition: "all 0.1s ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          padding: "1px 5px",
                          backgroundColor: C.woodDark,
                          borderRadius: 2,
                          fontSize: 9,
                          fontFamily: "monospace",
                          color: C.goldLight,
                        }}
                      >
                        CH {entry.chapter}
                      </span>
                      <Mono size={10} color={isSelected ? C.ivoryText : C.goldLight}>
                        {entry.date}
                      </Mono>
                    </div>
                    {entry.category === "verified" ? (
                      <CheckCircle size={13} color={isSelected ? C.ivoryText : C.greenArchival} />
                    ) : (
                      <AlertTriangle size={13} color={isSelected ? C.ivoryText : C.redWax} />
                    )}
                  </div>
                  <Text size={12} weight={700} color={isSelected ? "#FFFFFF" : C.ivoryText}>
                    {entry.title}
                  </Text>
                  <Text size={10} color={isSelected ? C.parchmentLight : C.sepiaMuted}>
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
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            overflowY: "auto",
            WebkitOverflowScrolling: "touch",
            touchAction: "pan-y",
          }}
        >
          {selectedEntry ? (
            <>
              <div style={{ borderBottom: `2px solid ${C.sepiaMuted}`, paddingBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span
                    style={{
                      padding: "2px 8px",
                      backgroundColor: selectedEntry.category === "verified" ? C.greenArchival : C.redWax,
                      borderRadius: 2,
                    }}
                  >
                    <Mono size={11} color="#FFFFFF">
                      {selectedEntry.category === "verified"
                        ? "PRIMARY HISTORICAL RECORD"
                        : "PURGED DISINFORMATION"}
                    </Mono>
                  </span>
                  <span
                    style={{
                      padding: "2px 6px",
                      backgroundColor: C.woodDark,
                      borderRadius: 2,
                    }}
                  >
                    <Mono size={11} color={C.goldLight}>
                      CHAPTER {selectedEntry.chapter}
                    </Mono>
                  </span>
                  <Mono size={12} color={C.woodBrown}>
                    {selectedEntry.date}
                  </Mono>
                </div>
                <Header size={22} color={C.sepiaInk}>
                  {selectedEntry.title}
                </Header>
                <Text size={12} color={C.sepiaMuted} style={{ fontStyle: "italic" }}>
                  {selectedEntry.subtitle}
                </Text>
              </div>

              {/* Body Paragraphs */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {selectedEntry.body.map((p, idx) => (
                  <Text key={idx} size={13} color={C.sepiaInk} style={{ lineHeight: 1.65 }}>
                    {p}
                  </Text>
                ))}
              </div>

              {/* Primary Source Citation Stamp */}
              <div
                style={{
                  marginTop: "auto",
                  padding: "10px 14px",
                  backgroundColor: "rgba(81, 54, 41, 0.08)",
                  borderLeft: `3px solid ${C.woodBrown}`,
                  borderRadius: "0 3px 3px 0",
                  display: "flex",
                  flexDirection: "column",
                  gap: 3,
                }}
              >
                <Mono size={10} color={C.sepiaMuted}>
                  PRIMARY SOURCE / ARCHIVAL VERIFICATION:
                </Mono>
                <Text size={11} weight={600} color={C.woodBrown}>
                  {selectedEntry.citation}
                </Text>
              </div>
            </>
          ) : (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
              <Mono size={12} color={C.sepiaMuted}>
                SELECT A DOSSIER RECORD FROM THE ARCHIVES
              </Mono>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
