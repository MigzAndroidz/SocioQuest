// SocioQuest Chapter 1: GOMBURZA (1872) Narrative & Dialogue Engine

export type AnomalySlot = "location" | "date" | "figures";

export type EvidenceCard = {
  id: string;
  slot: AnomalySlot;
  text: string;
  correct: boolean;
  citation: string;
};

export type TemporalCard = {
  id: string;
  stage: number; // 1 to 4
  date: string;
  title: string;
  description: string;
};

export type CodexEntry = {
  id: string;
  category: "verified" | "anomaly";
  title: string;
  subtitle: string;
  date: string;
  body: string[];
  citation: string;
};

export const CH1_LORE = {
  title: "1872: THE CAVITE MUTINY & GOMBURZA",
  era: "Spanish-Colonial Manila & Cavite (1872)",
  synopsis:
    "On January 20, 1872, around 200 Filipino soldiers and laborers at the San Felipe artillery arsenal in Cavite rose up after Governor-General Rafael de Izquierdo abruptly abolished their exemption from annual tribute and polo y servicio (forced labor). Spanish authorities seized upon the mutiny to falsely implicate secular Filipino priests fighting for parity against Spanish friars.",
};

export const CH1_EVIDENCE_CARDS: EvidenceCard[] = [
  {
    id: "ev_loc_true",
    slot: "location",
    text: "Fort San Felipe Arsenal, Cavite Puerto",
    correct: true,
    citation: "Official Spanish Military Registry & Dr. Trinidad Pardo de Tavera Account (1872)",
  },
  {
    id: "ev_loc_false",
    slot: "location",
    text: "Intramuros Governor Palace Armory, Manila",
    correct: false,
    citation: "Fabricated Anomaly: Attempted framing of central capital secular parishes",
  },
  {
    id: "ev_date_true",
    slot: "date",
    text: "Night of January 20, 1872 (Arsenal Uprising)",
    correct: true,
    citation: "Recorded Arsenal Logs during the feast of the Virgin of Loreto in Sampaloc",
  },
  {
    id: "ev_date_false",
    slot: "date",
    text: "June 12, 1872 (Mid-Year Rebellion)",
    correct: false,
    citation: "Fabricated Anomaly: Anachronistic confusion with Philippine Independence date",
  },
  {
    id: "ev_fig_true",
    slot: "figures",
    text: "Sgt. Fernando La Madrid & 200 Arsenal Laborers",
    correct: true,
    citation: "Eyewitness testimonies of mutineer commanders at Fort San Felipe",
  },
  {
    id: "ev_fig_false",
    slot: "figures",
    text: "Father Jose Burgos & Armed Clergy Brigade",
    correct: false,
    citation: "Fictional Spanish Prosecution Anomaly: Forged Izquierdo conspiracy report",
  },
];

export const CH1_TEMPORAL_CARDS: TemporalCard[] = [
  {
    id: "t1",
    stage: 1,
    date: "January 1, 1872",
    title: "Izquierdo Abolishes Exemptions",
    description: "Gov.-Gen. Rafael Izquierdo revokes historic tax and forced labor exemptions for Cavite shipyard and arsenal workers.",
  },
  {
    id: "t2",
    stage: 2,
    date: "January 20, 1872",
    title: "The Cavite Arsenal Uprising",
    description: "Sgt. Fernando La Madrid leads 200 workers in a mutiny at Fort San Felipe, mistakenly believing Manila troops would join.",
  },
  {
    id: "t3",
    stage: 3,
    date: "February 15, 1872",
    title: "Military Tribunal Conviction",
    description: "Spanish military court martial sentences Fathers Gomez, Burgos, and Zamora to death on fabricated conspiracy charges.",
  },
  {
    id: "t4",
    stage: 4,
    date: "February 17, 1872",
    title: "Martyrdom at Bagumbayan",
    description: "GOMBURZA executed by garrote vil in public at Bagumbayan, awakening national consciousness among young Jose Rizal and the reformists.",
  },
];

export const CH1_CODEX_ENTRIES: CodexEntry[] = [
  {
    id: "cdx_mutiny",
    category: "verified",
    title: "The 1872 Cavite Arsenal Mutiny",
    subtitle: "Local labor revolt weaponized into national conspiracy",
    date: "January 20, 1872",
    body: [
      "The uprising began at Fort San Felipe in Cavite Puerto. It was not a widespread separatist rebellion, but a spontaneous labor strike sparked by Gov.-Gen. Izquierdo's harsh repeal of centuries-old worker privileges.",
      "Arsenal workers mistook the fireworks of the Sampaloc patron saint fiesta for the prearranged signal of general revolt. Spanish reinforcement forces led by General Felipe Ginovés swiftly stormed the fort within 24 hours.",
    ],
    citation: "Historical Account by Dr. Trinidad H. Pardo de Tavera, Philippine Historical Committee",
  },
  {
    id: "cdx_gomburza",
    category: "verified",
    title: "Fathers Mariano Gomez, Jose Burgos & Jacinto Zamora",
    subtitle: "Secular clergy champions targeted by friar estates",
    date: "February 17, 1872",
    body: [
      "Father Mariano Gomez (73), Father Jose Burgos (35), and Father Jacinto Zamora (36) were prominent Filipino diocesan priests who led the secularization movement demanding Filipino parishes be governed by secular native clergy rather than Spanish regular friars.",
      "Despite zero evidence linking them to La Madrid's mutiny, Spanish authorities coerced a false testimony from captured soldier Francisco Saldua in exchange for a promised pardon.",
    ],
    citation: "Historical Archives, Archdiocese of Manila & University of Santo Tomas Records",
  },
  {
    id: "cdx_rizal_impact",
    category: "verified",
    title: "Awakening of National Consciousness",
    subtitle: "The catalyst for the Propaganda Movement & El Filibusterismo",
    date: "1872–1891",
    body: [
      "The public martyrdom of the three priests deeply scarred 11-year-old Jose Rizal, whose elder brother Paciano lived with Father Burgos. Rizal later dedicated his second novel, El Filibusterismo (1891), to their memory.",
      "The tragedy unified regional identities into a collective Filipino consciousness, sparking the Propaganda Movement.",
    ],
    citation: "National Historical Commission of the Philippines (NHCP)",
  },
  {
    id: "cdx_anomaly_burgos",
    category: "anomaly",
    title: "Fictional Anomaly: Burgos Armed Militia",
    subtitle: "Purged colonial fabrication",
    date: "1872 Disinformation",
    body: [
      "CORRUPTED RECORD: Certain colonial dispatches claimed Father Jose Burgos held secret rifle caches and planned to declare himself head of a revolutionary junta.",
      "HISTORICAL TRUTH: Burgos was an intellectual and theologian who pursued reform strictly through legal petitions to the Spanish Crown. No weapons or revolutionary correspondence were ever recovered.",
    ],
    citation: "Exposed via Primary Trial Transcripts, Manila Archival Restoration",
  },
  {
    id: "cdx_anomaly_exemption",
    category: "anomaly",
    title: "Fictional Anomaly: Intramuros Origin Lie",
    subtitle: "Purged administrative deception",
    date: "1872 Disinformation",
    body: [
      "CORRUPTED RECORD: Colonial reports forwarded to Madrid claimed the uprising was planned inside the Walled City to overthrow the Governor-General directly.",
      "HISTORICAL TRUTH: The mutiny was strictly isolated to the Cavite naval shipyard and artillery barracks due to immediate labor wage grievances.",
    ],
    citation: "Comparative analysis of French consular dispatches and governor reports (1872)",
  },
];
