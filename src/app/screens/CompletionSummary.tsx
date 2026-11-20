import React from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { Award, CheckCircle2, ShieldCheck, BookOpen, ArrowRight, Sparkles } from "lucide-react";
import { getChapterStory, type ChapterId } from "../game/story";

const CHAPTER_EPILOGUES: Record<
  ChapterId,
  {
    quote: string;
    source: string;
    nextLabel: string;
    nextChapter: ChapterId | null;
  }
> = {
  1: {
    quote:
      "“Without 1872 there would not now be any Plaridel, or Jaena, or Sanciangco, nor would the generous associations of Filipinos in Europe exist. Without 1872 Rizal would now be a Jesuit and instead of writing Noli Me Tangere would have written the opposite.”",
    source: "— Dr. Jose Rizal (Letter to Mariano Ponce, April 1889)",
    nextLabel: "PROCEED TO CHAPTER 2: PROPAGANDA MOVEMENT ➔",
    nextChapter: 2,
  },
  2: {
    quote:
      "“Our mission is to combat reaction, to stop any step backward, to applaud and accept every liberal idea, to defend all progress; in a word, to be one more propagandist of democratic ideals.”",
    source: "— Graciano López Jaena (La Solidaridad, Vol. 1, No. 1, Barcelona, 1889)",
    nextLabel: "PROCEED TO CHAPTER 3: THE KATIPUNAN ➔",
    nextChapter: 3,
  },
  3: {
    quote:
      "“Ang kabanalan ay ang pagkakawanggawa, ang pag-ibig sa kapwa at ang isukat ang bawat kilos, gawa't pangungusap sa talagang Katuwiran.”",
    source: "— Emilio Jacinto ('Pingkian'), Kartilya ng Katipunan (1896)",
    nextLabel: "PROCEED TO CHAPTER 4: INDEPENDENCE AT KAWIT ➔",
    nextChapter: 4,
  },
  4: {
    quote:
      "“And having as witness to the rectitude of our intentions the Supreme Judge of the Universe... we proclaim and solemnly declare that the inhabitants of these Philippine Islands are and have the right to be free and independent.”",
    source: "— Don Ambrosio Rianzares Bautista, Acta de la Proclamación (June 12, 1898)",
    nextLabel: "VIEW GRAND CAMPAIGN TRIUMPH ➔",
    nextChapter: null,
  },
};

export function CompletionSummary({
  chapterId = 1,
  threatLevel,
  anomaliesRestored,
  onProceed,
  onViewCampaignSummary,
}: {
  chapterId?: ChapterId;
  threatLevel: number;
  anomaliesRestored: number;
  onProceed: () => void;
  onViewCampaignSummary?: () => void;
}) {
  const story = getChapterStory(chapterId);
  const epilogue = CHAPTER_EPILOGUES[chapterId] || CHAPTER_EPILOGUES[1];
  const isFinalChapter = chapterId === 4;

  return (
    <div
      style={{
        width: 1280,
        height: 720,
        backgroundColor: C.nearBlack,
        background: `radial-gradient(circle at 50% 50%, ${C.capizNavy} 0%, ${C.capizNavyDark} 60%, ${C.mahogany} 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 28,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative Gold Radial Glow */}
      <div
        className="sq-candle-flicker"
        style={{
          position: "absolute",
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(232, 168, 56, 0.25) 0%, rgba(18, 35, 62, 0) 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Main Ornate Gold-Trimmed Plaque */}
      <div
        style={{
          width: 840,
          backgroundColor: C.mahogany92,
          padding: "30px 44px",
          ...rpgBorder(true, 4),
          boxShadow: `0 12px 32px rgba(0,0,0,0.9), 0 0 0 3px ${C.nearBlack}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          zIndex: 10,
        }}
      >
        {/* Sunburst Crest Icon */}
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: "50%",
            backgroundColor: C.woodDark,
            border: `3px solid ${C.gold}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 0 16px rgba(232, 168, 56, 0.6)`,
          }}
        >
          <Award size={32} color={C.gold} />
        </div>

        {/* Header & Subtitle */}
        <div style={{ textAlign: "center" }}>
          <Mono size={12} color={C.goldLight}>
            TIMELINE INTEGRITY RESTORED • CHAPTER {chapterId} OF 4
          </Mono>
          <Header size={26} color={C.gold} style={{ marginTop: 4 }}>
            {story.summary.title}
          </Header>
          <Text size={12} color={C.ivoryText} style={{ display: "block", marginTop: 4, maxWidth: 700 }}>
            {story.summary.description}
          </Text>
        </div>

        {/* 3 Metric Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 14,
            width: "100%",
          }}
        >
          {/* Anomalies Card */}
          <div
            style={{
              padding: 12,
              backgroundColor: C.greenArchivalBg,
              border: `2px solid ${C.greenArchival}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <CheckCircle2 size={16} color={C.greenArchival} />
            <Mono size={10} color={C.greenArchival}>
              ANOMALIES PURGED
            </Mono>
            <Text size={16} weight={700} color="#FFFFFF">
              {anomaliesRestored} / 2 (100%)
            </Text>
          </div>

          {/* Threat Card */}
          <div
            style={{
              padding: 12,
              backgroundColor: "rgba(232, 168, 56, 0.12)",
              border: `2px solid ${C.gold}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <ShieldCheck size={16} color={C.gold} />
            <Mono size={10} color={C.goldLight}>
              FINAL THREAT LEVEL
            </Mono>
            <Text size={16} weight={700} color={C.goldLight}>
              {threatLevel}% (DISCREET)
            </Text>
          </div>

          {/* Codex Card */}
          <div
            style={{
              padding: 12,
              backgroundColor: C.woodDark,
              border: `2px solid ${C.woodBrown}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <BookOpen size={16} color={C.ivoryText} />
            <Mono size={10} color={C.sepiaMuted}>
              ERA ARCHIVES
            </Mono>
            <Text size={16} weight={700} color={C.ivoryText}>
              5 DOSSIERS SECURED
            </Text>
          </div>
        </div>

        {/* Historical Epilogue Parchment Card */}
        <div
          style={{
            width: "100%",
            backgroundColor: C.parchment,
            padding: "14px 18px",
            borderRadius: 3,
            border: `2px solid ${C.nearBlack}`,
            boxShadow: `inset 0 1px 0 0 #FFFFFF`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
            <Mono size={10} color={C.woodBrown}>
              HISTORICAL SIGNIFICANCE &amp; WITNESS RECORD:
            </Mono>
          </div>
          <Text size={12} color={C.sepiaInk} style={{ lineHeight: 1.55 }}>
            {epilogue.quote}
          </Text>
          <Text
            size={11}
            weight={600}
            color={C.woodBrown}
            style={{ display: "block", marginTop: 4, textAlign: "right" }}
          >
            {epilogue.source}
          </Text>
        </div>

        {/* Proceed Action Button */}
        <div style={{ display: "flex", gap: 14, marginTop: 4 }}>
          {isFinalChapter && onViewCampaignSummary ? (
            <PixelButton
              variant="gold"
              onClick={onViewCampaignSummary}
              icon={<Sparkles size={16} />}
              style={{ padding: "12px 32px", fontSize: 14 }}
            >
              VIEW GRAND CAMPAIGN TRIUMPH ➔
            </PixelButton>
          ) : (
            <PixelButton
              variant="gold"
              onClick={onProceed}
              icon={<ArrowRight size={16} />}
              style={{ padding: "12px 32px", fontSize: 14 }}
            >
              {epilogue.nextLabel}
            </PixelButton>
          )}
        </div>
      </div>
    </div>
  );
}
