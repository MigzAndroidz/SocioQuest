import React, { useState } from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton, IconButton } from "../components/Pixel";
import { Lock, CheckCircle2, BookOpen, Compass, ArrowLeft, Sparkles, Award } from "lucide-react";
import { CHAPTER_CONFIGS, type ChapterId } from "../game/story";

export function TimelineMap({
  currentChapter = 1,
  unlockedChapters = [1],
  completedChapters = { 1: false, 2: false, 3: false, 4: false },
  onBackToMenu,
  onEnterChapter,
  onOpenCodex,
  onViewCampaignSummary,
}: {
  currentChapter?: ChapterId;
  unlockedChapters?: ChapterId[];
  completedChapters?: Record<ChapterId, boolean>;
  onBackToMenu: () => void;
  onEnterChapter: (ch: ChapterId) => void;
  onOpenCodex: () => void;
  onViewCampaignSummary?: () => void;
}) {
  const [selectedChapterId, setSelectedChapterId] = useState<ChapterId>(currentChapter);

  const chapters: Array<{
    id: ChapterId;
    era: string;
    title: string;
    location: string;
    unlocked: boolean;
    completed: boolean;
  }> = [
    {
      id: 1,
      era: CHAPTER_CONFIGS[1].era,
      title: CHAPTER_CONFIGS[1].title,
      location: CHAPTER_CONFIGS[1].location,
      unlocked: unlockedChapters.includes(1),
      completed: !!completedChapters[1],
    },
    {
      id: 2,
      era: CHAPTER_CONFIGS[2].era,
      title: CHAPTER_CONFIGS[2].title,
      location: CHAPTER_CONFIGS[2].location,
      unlocked: unlockedChapters.includes(2),
      completed: !!completedChapters[2],
    },
    {
      id: 3,
      era: CHAPTER_CONFIGS[3].era,
      title: CHAPTER_CONFIGS[3].title,
      location: CHAPTER_CONFIGS[3].location,
      unlocked: unlockedChapters.includes(3),
      completed: !!completedChapters[3],
    },
    {
      id: 4,
      era: CHAPTER_CONFIGS[4].era,
      title: CHAPTER_CONFIGS[4].title,
      location: CHAPTER_CONFIGS[4].location,
      unlocked: unlockedChapters.includes(4),
      completed: !!completedChapters[4],
    },
  ];

  const selectedDossier = CHAPTER_CONFIGS[selectedChapterId] || CHAPTER_CONFIGS[1];
  const isSelectedUnlocked = unlockedChapters.includes(selectedChapterId);
  const isSelectedCompleted = !!completedChapters[selectedChapterId];
  const allCompleted = chapters.every((c) => c.completed);
  const totalCompletedCount = chapters.filter((c) => c.completed).length;

  return (
    <div
      style={{
        width: 1280,
        height: 720,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        backgroundColor: C.woodDark,
        background: `radial-gradient(circle at 50% 50%, ${C.woodDark} 0%, ${C.mahogany} 70%, ${C.nearBlack} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Top Nav Bar */}
      <div
        style={{
          height: 56,
          padding: "0 24px",
          backgroundColor: C.mahogany92,
          borderBottom: `2px solid ${C.nearBlack}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 20,
        }}
      >
        <PixelButton variant="mahogany" onClick={onBackToMenu} icon={<ArrowLeft size={16} />}>
          MAIN MENU
        </PixelButton>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Header size={16} color={C.gold}>
            PHILIPPINE REVOLUTION TIMELINE (1872–1898)
          </Header>
          <Mono size={11} color={C.sepiaMuted}>
            TEMPORAL CARTOGRAPHY • 4-ERA RESTORATION CAMPAIGN
          </Mono>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {allCompleted && onViewCampaignSummary && (
            <PixelButton
              variant="gold"
              onClick={onViewCampaignSummary}
              icon={<Award size={14} />}
              style={{ fontSize: 11, padding: "6px 12px" }}
            >
              GRAND TRIUMPH
            </PixelButton>
          )}

          <div
            style={{
              padding: "4px 12px",
              backgroundColor: C.woodDark,
              ...rpgBorder(false, 3),
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Compass size={14} color={C.gold} />
            <Mono size={12} color={C.goldLight}>
              Eras Mastered: {totalCompletedCount}/4
            </Mono>
          </div>
          <IconButton icon={<BookOpen size={16} />} label="Codex" onClick={onOpenCodex} />
        </div>
      </div>

      {/* Cartographer's Desk & Parchment Map Surface */}
      <div
        style={{
          flex: 1,
          margin: "18px 24px",
          backgroundColor: C.parchment,
          borderRadius: 4,
          border: `2px solid ${C.nearBlack}`,
          boxShadow: `inset 0 0 20px rgba(81, 54, 41, 0.4), 0 4px 16px rgba(0,0,0,0.8)`,
          position: "relative",
          display: "flex",
          flexDirection: "column",
          padding: 24,
          overflow: "hidden",
        }}
      >
        {/* Subtle Map Topography / Compass Watermark */}
        <div
          style={{
            position: "absolute",
            top: 20,
            right: 40,
            opacity: 0.12,
            pointerEvents: "none",
          }}
        >
          <Compass size={180} color={C.woodBrown} />
        </div>

        {/* 4 Chapter Medallions along a Brass Timeline Track */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 16,
            marginTop: 24,
            zIndex: 10,
          }}
        >
          {chapters.map((ch) => {
            const isSelected = selectedChapterId === ch.id;
            return (
              <div
                key={ch.id}
                onClick={() => {
                  if (ch.unlocked) {
                    setSelectedChapterId(ch.id);
                  }
                }}
                style={{
                  padding: 16,
                  backgroundColor: isSelected
                    ? C.mahogany
                    : ch.unlocked
                    ? C.woodDark
                    : "rgba(28, 17, 10, 0.65)",
                  ...rpgBorder(isSelected, 4),
                  cursor: ch.unlocked ? "pointer" : "not-allowed",
                  opacity: ch.unlocked ? 1 : 0.6,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  position: "relative",
                  transition: "all 0.15s ease",
                  transform: isSelected ? "translateY(-3px)" : "none",
                  boxShadow: isSelected ? `0 0 14px rgba(232, 168, 56, 0.4)` : "none",
                  touchAction: "manipulation",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span
                    style={{
                      padding: "2px 8px",
                      backgroundColor: isSelected ? C.gold : ch.unlocked ? C.woodBrown : C.nearBlack,
                      borderRadius: 2,
                    }}
                  >
                    <Mono size={11} color={isSelected ? C.mahogany : C.ivoryText}>
                      CHAPTER {ch.id}
                    </Mono>
                  </span>
                  {ch.completed ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <CheckCircle2 size={16} color={C.greenArchival} />
                      <Mono size={10} color={C.greenArchival}>
                        PURGED
                      </Mono>
                    </div>
                  ) : ch.unlocked ? (
                    <Sparkles size={15} color={C.gold} />
                  ) : (
                    <Lock size={15} color={C.sepiaMuted} />
                  )}
                </div>

                <Header size={18} color={isSelected ? C.gold : ch.unlocked ? C.goldLight : C.sepiaMuted}>
                  {ch.era}
                </Header>

                <Text
                  size={12}
                  weight={600}
                  color={isSelected ? C.ivoryText : ch.unlocked ? C.parchmentLight : C.sepiaMuted}
                  style={{ lineHeight: 1.4 }}
                >
                  {ch.title}
                </Text>

                <div style={{ marginTop: "auto", paddingTop: 8 }}>
                  <Mono
                    size={10}
                    color={
                      ch.completed
                        ? C.greenArchival
                        : isSelected
                        ? C.goldLight
                        : ch.unlocked
                        ? C.goldShadow
                        : C.sepiaMuted
                    }
                  >
                    {ch.completed
                      ? "ERA RESTORED • REPLAYABLE"
                      : ch.unlocked
                      ? "ERA UNLOCKED • READY"
                      : "LOCKED • COMPLETE PREV ERA"}
                  </Mono>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Chapter Dossier Drawer */}
        <div
          style={{
            marginTop: "auto",
            backgroundColor: C.mahogany92,
            padding: "16px 22px",
            ...rpgBorder(true, 4),
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 10,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 5, maxWidth: 820 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ padding: "2px 6px", backgroundColor: C.gold, borderRadius: 2 }}>
                <Mono size={11} color={C.mahogany}>
                  {isSelectedCompleted ? "RESTORED DOSSIER" : "ACTIVE DOSSIER"}
                </Mono>
              </span>
              <Text size={14} weight={700} color={C.gold}>
                Chapter {selectedDossier.id}: {selectedDossier.title} ({selectedDossier.era})
              </Text>
            </div>
            <Text size={12} color={C.ivoryText} style={{ lineHeight: 1.5 }}>
              {selectedDossier.synopsis}
            </Text>
            <div style={{ display: "flex", gap: 14, marginTop: 2 }}>
              <Mono size={11} color={C.parchmentLight}>
                • Target: {selectedDossier.location}
              </Mono>
              <Mono size={11} color={C.parchmentLight}>
                • Anomalies: 2 Verification Tasks
              </Mono>
            </div>
          </div>

          <div>
            {isSelectedUnlocked ? (
              <PixelButton
                variant="gold"
                onClick={() => onEnterChapter(selectedChapterId)}
                style={{ padding: "12px 28px", fontSize: 14 }}
              >
                ENTER {selectedDossier.era.split("–")[0].trim()} ➔
              </PixelButton>
            ) : (
              <div
                style={{
                  padding: "10px 18px",
                  backgroundColor: C.woodDark,
                  border: `2px solid ${C.sepiaMuted}`,
                  borderRadius: 3,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Lock size={16} color={C.sepiaMuted} />
                <Mono size={12} color={C.sepiaMuted}>
                  LOCKED ERA
                </Mono>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
