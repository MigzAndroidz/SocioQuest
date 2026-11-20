// SocioQuest Philippine Revolution Campaign (1872–1898)
// Narrative Engine, Dossier Registry, and Historical Codex Data

export type ChapterId = 1 | 2 | 3 | 4;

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

export type DialogueChoice = {
  id: number;
  text: string;
  type: "verified" | "caution" | "neutral";
  response: string;
  threat: number;
  unlocksCodexId?: string;
};

export type WitnessLore = {
  name: string;
  title: string;
  era: string;
  prompt: string;
  choices: DialogueChoice[];
};

export type CodexEntry = {
  id: string;
  chapter: ChapterId;
  category: "verified" | "anomaly";
  title: string;
  subtitle: string;
  date: string;
  body: string[];
  citation: string;
};

export type ChapterStory = {
  id: ChapterId;
  era: string;
  title: string;
  location: string;
  synopsis: string;
  objectiveDoc: string;
  objectiveTemporal: string;
  subtaskDoc: string;
  subtaskTemporal: string;
  documentTitle: string;
  documentType: string;
  documentSubtitle: string;
  witness: WitnessLore;
  evidenceCards: EvidenceCard[];
  temporalAnchor: TemporalCard;
  temporalCards: TemporalCard[];
  summary: {
    title: string;
    subtitle: string;
    description: string;
  };
};

export const CHAPTER_CONFIGS: Record<ChapterId, ChapterStory> = {
  1: {
    id: 1,
    era: "1872",
    title: "The Cavite Mutiny & GOMBURZA",
    location: "Spanish-Colonial Manila & Cavite Puerto (1872)",
    synopsis:
      "On January 20, 1872, approximately 200 Filipino soldiers and laborers at Fort San Felipe in Cavite mutinied following Governor-General Rafael de Izquierdo's sudden revocation of tax and forced-labor exemptions. Spanish colonial authorities seized upon the isolated labor uprising to falsely implicate secular Filipino priests fighting for church equality against Spanish friars.",
    objectiveDoc: "Investigate the Falsified 1872 Cavite Report",
    objectiveTemporal: "Restore the Chronological Sequence of 1872",
    subtaskDoc: "Speak with Sacristan Mateo & inspect anomalous decree",
    subtaskTemporal: "Chronological anomaly open at archive pedestal",
    documentTitle: "CORRUPTED COLONIAL DISPATCH: FORT SAN FELIPE REVOLT",
    documentType: "Spanish Military Prosecution Docket (1872)",
    documentSubtitle: "Fabricated report by Gov.-Gen. Rafael de Izquierdo alleging clerical conspiracy",
    witness: {
      name: "Sacristan Mateo",
      title: "Archival Witness",
      era: "1872",
      prompt:
        "“The official chronicles forwarded to Madrid are full of deceit. They claim Father Burgos commanded the soldiers at Fort San Felipe with rifles. You carry the field satchel of an archival researcher... what do you wish to verify?”",
      choices: [
        {
          id: 1,
          text: "Inquire into Governor-General Izquierdo's decree revoking arsenal worker exemptions.",
          type: "verified",
          response:
            "“Bless you for seeing the truth. The shipyard laborers were not plotting rebellion; they were robbed of their wages and forced into unpaid labor. The friars are manipulating Izquierdo to blame Father Burgos!”",
          threat: 0,
          unlocksCodexId: "cdx_mutiny",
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
      ],
    },
    evidenceCards: [
      {
        id: "ev1_loc_true",
        slot: "location",
        text: "Fort San Felipe Arsenal, Cavite Puerto",
        correct: true,
        citation: "Official Spanish Military Registry & Dr. Trinidad Pardo de Tavera Account (1872)",
      },
      {
        id: "ev1_loc_false",
        slot: "location",
        text: "Intramuros Governor Palace Armory, Manila",
        correct: false,
        citation: "Fabricated Anomaly: Attempted framing of central capital secular parishes",
      },
      {
        id: "ev1_date_true",
        slot: "date",
        text: "Night of January 20, 1872 (Arsenal Uprising)",
        correct: true,
        citation: "Recorded Arsenal Logs during the feast of the Virgin of Loreto in Sampaloc",
      },
      {
        id: "ev1_date_false",
        slot: "date",
        text: "June 12, 1872 (Mid-Year Rebellion)",
        correct: false,
        citation: "Fabricated Anomaly: Anachronistic confusion with Philippine Independence date",
      },
      {
        id: "ev1_fig_true",
        slot: "figures",
        text: "Sgt. Fernando La Madrid & 200 Arsenal Laborers",
        correct: true,
        citation: "Eyewitness testimonies of mutineer commanders at Fort San Felipe",
      },
      {
        id: "ev1_fig_false",
        slot: "figures",
        text: "Father Jose Burgos & Armed Clergy Brigade",
        correct: false,
        citation: "Fictional Spanish Prosecution Anomaly: Forged Izquierdo conspiracy report",
      },
    ],
    temporalAnchor: {
      id: "t1_1",
      stage: 1,
      date: "January 1, 1872",
      title: "Izquierdo Abolishes Exemptions",
      description:
        "Gov.-Gen. Rafael Izquierdo revokes historic tax and forced labor exemptions for Cavite shipyard and arsenal workers.",
    },
    temporalCards: [
      {
        id: "t1_4",
        stage: 4,
        date: "February 17, 1872",
        title: "Martyrdom at Bagumbayan",
        description:
          "GOMBURZA executed by garrote vil in public at Bagumbayan, awakening national consciousness among young Jose Rizal and the reformists.",
      },
      {
        id: "t1_2",
        stage: 2,
        date: "January 20, 1872",
        title: "The Cavite Arsenal Uprising",
        description:
          "Sgt. Fernando La Madrid leads 200 workers in a mutiny at Fort San Felipe, mistakenly believing Manila troops would join.",
      },
      {
        id: "t1_3",
        stage: 3,
        date: "February 15, 1872",
        title: "Military Tribunal Conviction",
        description:
          "Spanish military court martial sentences Fathers Gomez, Burgos, and Zamora to death on fabricated conspiracy charges.",
      },
    ],
    summary: {
      title: "CHAPTER 1: GOMBURZA (1872)",
      subtitle: "The Cavite Mutiny & Martyrdom of Secular Clergy",
      description:
        "The colonial disinformation framing secular clergy for the Cavite Mutiny has been purged. The martyrdom of Fathers Gomez, Burgos, and Zamora ignited the awakening of Filipino national consciousness.",
    },
  },

  2: {
    id: 2,
    era: "1880s–1892",
    title: "The Propaganda Movement",
    location: "Barcelona & Madrid Reformist Printshops (1880s–1892)",
    synopsis:
      "Following the tragedy of 1872, young Filipino expatriates in Spain—known as the Ilustrados—founded the Propaganda Movement. Through their fortnightly newspaper La Solidaridad, Jose Rizal, Marcelo H. del Pilar, and Graciano López Jaena waged an intellectual crusade for legal equality, freedom of speech, secularization, and Philippine representation in the Spanish Cortes.",
    objectiveDoc: "Expose the Censored Reformist Printing Dossier",
    objectiveTemporal: "Chronicle the Great Literary Awakening (1887–1892)",
    subtaskDoc: "Speak with Typesetter Mariano & verify reformist publication",
    subtaskTemporal: "Sequence the timeline of reform novels and societies",
    documentTitle: "CORRUPTED REPORT: LA SOLIDARIDAD PRINTING DISPATCH",
    documentType: "Spanish Censorship & Ministry Investigation (1889)",
    documentSubtitle: "Forged secret report alleging armed sedition by Filipino reformist writers in Spain",
    witness: {
      name: "Mariano Ponce",
      title: "Reformist Typesetter",
      era: "1889",
      prompt:
        "“The Spanish censorship office in Manila intercepts our parcels. They accuse La Solidaridad of smuggling blueprints for violent rebellion, but our weapon is the printing press, logic, and parliamentary reform! What truth are you here to safeguard?”",
      choices: [
        {
          id: 1,
          text: "Inquire into the pen names and peaceful reformist mission of La Solidaridad.",
          type: "verified",
          response:
            "“Indeed! Marcelo H. del Pilar writes as ‘Plaridel’, Rizal as ‘Dimasalang’ and ‘Laong Laan’, and myself as ‘Tikbalang’. We advocate for Philippine representation in the Spanish Cortes and equal rights before the law, not armed violence!”",
          threat: 0,
          unlocksCodexId: "cdx_propaganda_pen_names",
        },
        {
          id: 2,
          text: "Ask if Andres Bonifacio is secretly funding the newspaper with insurgent weapons.",
          type: "caution",
          response:
            "“Madness! Lower your voice! Bonifacio was only a young clerk in Manila then, not a publisher in Spain! Spreading tales of armed insurgency only gives the friars pretext to ban our peaceful paper!”",
          threat: 15,
        },
        {
          id: 3,
          text: "Ask why the paper was founded in Barcelona before moving to Madrid.",
          type: "neutral",
          response:
            "“We founded it in Barcelona on February 15, 1889, under Graciano López Jaena. By November, Del Pilar took over the editorship and we transferred headquarters to Madrid to petition ministers directly!”",
          threat: 0,
        },
      ],
    },
    evidenceCards: [
      {
        id: "ev2_loc_true",
        slot: "location",
        text: "Barcelona & Madrid, Spain (Reformist Presses)",
        correct: true,
        citation: "Historical Masthead & Archives of La Solidaridad (Barcelona 1889, Madrid 1889–1895)",
      },
      {
        id: "ev2_loc_false",
        slot: "location",
        text: "Balintawak Secret Foundry, Manila",
        correct: false,
        citation: "Fabricated Anomaly: Framing peaceful European reformists with armed Katipunan outposts",
      },
      {
        id: "ev2_date_true",
        slot: "date",
        text: "February 15, 1889 (Inaugural Issue of La Solidaridad)",
        correct: true,
        citation: "Official Publication Date of La Solidaridad Vol. 1, No. 1 in Barcelona",
      },
      {
        id: "ev2_date_false",
        slot: "date",
        text: "August 23, 1896 (Declaration of Armed War)",
        correct: false,
        citation: "Fabricated Anomaly: Anachronistic conflation with the Cry of Pugad Lawin",
      },
      {
        id: "ev2_fig_true",
        slot: "figures",
        text: "Graciano López Jaena, Marcelo H. del Pilar & Jose Rizal",
        correct: true,
        citation: "Triumvirate of the Propaganda Movement & Official Editorial Masthead",
      },
      {
        id: "ev2_fig_false",
        slot: "figures",
        text: "Andres Bonifacio & Emilio Aguinaldo",
        correct: false,
        citation: "Fabricated Anomaly: Inserting military commanders into a peaceful reform newspaper",
      },
    ],
    temporalAnchor: {
      id: "t2_1",
      stage: 1,
      date: "March 1887",
      title: "Publication of Noli Me Tangere",
      description:
        "Jose Rizal publishes Noli Me Tangere in Berlin with financial aid from Maximo Viola, exposing friar abuses in the Philippines.",
    },
    temporalCards: [
      {
        id: "t2_4",
        stage: 4,
        date: "July 3, 1892",
        title: "Founding of La Liga Filipina",
        description:
          "Rizal returns to Manila and establishes La Liga Filipina in Ilaya, Tondo, advocating mutual defense and socioeconomic reform before his arrest.",
      },
      {
        id: "t2_2",
        stage: 2,
        date: "February 15, 1889",
        title: "Launch of La Solidaridad",
        description:
          "The inaugural issue of La Solidaridad is published in Barcelona under Graciano López Jaena to spearhead peaceful parliamentary campaigns.",
      },
      {
        id: "t2_3",
        stage: 3,
        date: "September 1891",
        title: "Publication of El Filibusterismo",
        description:
          "Rizal finishes his darker political sequel in Ghent, Belgium, dedicated to GOMBURZA and financed by Valentin Ventura.",
      },
    ],
    summary: {
      title: "CHAPTER 2: THE PROPAGANDA MOVEMENT (1880s–1892)",
      subtitle: "The Pen, the Press, and the Awakening of a Nation",
      description:
        "The corrupted dispatches attempting to conflate the peaceful Propaganda Movement with armed uprisings have been cleansed. The writings of Rizal, Del Pilar, and López Jaena permanently transformed the colonial debate.",
    },
  },

  3: {
    id: 3,
    era: "1892–1896",
    title: "The Katipunan & Revolution",
    location: "Tondo & Balintawak Underground Assembly (1892–1896)",
    synopsis:
      "Following the arrest and exile of Jose Rizal to Dapitan on July 7, 1892, Andres Bonifacio, Ladislao Diwa, and Teodoro Plata realized peaceful reform was exhausted. That night in Tondo, they founded the secret society Kataas-taasang, Kagalang-galangang Katipunan ng mga Anak ng Bayan (KKK) with the goal of complete independence from Spain through armed revolution.",
    objectiveDoc: "Decipher the Secret Katipunan Founding Minutes",
    objectiveTemporal: "Sequence the Outbreak of the 1896 Revolution",
    subtaskDoc: "Speak with Katipunero Julian & examine the secret pact",
    subtaskTemporal: "Order the timeline from founding to the Cry of Pugad Lawin",
    documentTitle: "CORRUPTED COLONIAL POLICE DOSSIER: TONDO CONSPIRACY",
    documentType: "Guardia Civil Secret Surveillance Report (1892–1896)",
    documentSubtitle: "Falsified police report smearing the Katipunan as banditry and fabricating foreign conspiracies",
    witness: {
      name: "Hermano Julian",
      title: "Katipunan Courier",
      era: "1896",
      prompt:
        "“Kapatid! The guardia civil and parish curates are combing every street in Tondo. Spanish reports brand our brotherhood as mere highway bandits and cutthroats. Speak the password of the third degree so I know you are true to the Katipunan!”",
      choices: [
        {
          id: 1,
          text: "Recite Emilio Jacinto's Kartilya ng Katipunan and the code of moral brotherhood.",
          type: "verified",
          response:
            "“May pag-asa! You speak the noble words of Pingkian (Emilio Jacinto). Our struggle is not for theft or slaughter, but for the moral elevation, mutual protection, and total freedom of the Tagalog nation!”",
          threat: 0,
          unlocksCodexId: "cdx_kartilya",
        },
        {
          id: 2,
          text: "Ask if the Katipunan is already flying the 1898 blue-red-and-white sun flag.",
          type: "caution",
          response:
            "“What strange flag do you speak of?! That banner does not exist! Our sacred standard is the red banner of the Katipunan, sewn with the three K's representing Kataas-taasang, Kagalang-galangang Katipunan! Your confusion reeks of an infiltrator!”",
          threat: 15,
        },
        {
          id: 3,
          text: "Inquire into the printing of Kalayaan at the secret press in Binondo.",
          type: "neutral",
          response:
            "“Valenzuela, Jacinto, and Bonifacio worked the manual press in secret on Calle Lavezares. We circulated thousands of copies under the false masthead of Yokohama, swelling our ranks from hundreds to over thirty thousand!”",
          threat: 0,
        },
      ],
    },
    evidenceCards: [
      {
        id: "ev3_loc_true",
        slot: "location",
        text: "Calle Azcarraga, Tondo, Manila (House of Deodato Arellano)",
        correct: true,
        citation: "Primary Memoirs of Dr. Pio Valenzuela & Ladislao Diwa on KKK Founding (1892)",
      },
      {
        id: "ev3_loc_false",
        slot: "location",
        text: "Biak-na-Bato Mountain Fortress, Bulacan",
        correct: false,
        citation: "Fabricated Anomaly: Conflating the 1892 urban founding with the 1897 mountain pact",
      },
      {
        id: "ev3_date_true",
        slot: "date",
        text: "Night of July 7, 1892 (Prompted by Rizal's Deportation)",
        correct: true,
        citation: "Official Katipunan Records following Gov.-Gen. Eulogio Despujol's decree",
      },
      {
        id: "ev3_date_false",
        slot: "date",
        text: "December 14, 1897 (Pact Signing Date)",
        correct: false,
        citation: "Fabricated Anomaly: Anachronistic 5-year jump to the Truce of Biak-na-Bato",
      },
      {
        id: "ev3_fig_true",
        slot: "figures",
        text: "Andres Bonifacio, Ladislao Diwa & Teodoro Plata",
        correct: true,
        citation: "Founding members of the Katipunan supreme council (Kataas-taasang Sanggunian)",
      },
      {
        id: "ev3_fig_false",
        slot: "figures",
        text: "Governor-General Primo de Rivera & Pedro Paterno",
        correct: false,
        citation: "Fabricated Anomaly: Forged Spanish colonial negotiation docket from 1897",
      },
    ],
    temporalAnchor: {
      id: "t3_1",
      stage: 1,
      date: "July 7, 1892",
      title: "Founding of the Katipunan",
      description:
        "Following the announcement of Jose Rizal's deportation to Dapitan, Bonifacio and compatriots establish the secret society in Tondo.",
    },
    temporalCards: [
      {
        id: "t3_4",
        stage: 4,
        date: "Late August 1896",
        title: "The Cry of Pugad Lawin & Outbreak",
        description:
          "Katipuneros tear their cedulas in defiance, declare open rebellion against Spain, and launch the Battle of San Juan del Monte.",
      },
      {
        id: "t3_2",
        stage: 2,
        date: "March 1896",
        title: "Publication of Kalayaan",
        description:
          "The single historic issue of Kalayaan is printed secretly in Binondo, triggering an explosive surge in Katipunan membership across Luzon.",
      },
      {
        id: "t3_3",
        stage: 3,
        date: "August 19, 1896",
        title: "Discovery of the Katipunan",
        description:
          "Teodoro Patiño reveals the secret society to Father Mariano Gil at Tondo convent, triggering widespread Spanish arrests and raids.",
      },
    ],
    summary: {
      title: "CHAPTER 3: THE KATIPUNAN & REVOLUTION (1892–1896)",
      subtitle: "The Secret Society and the Cry of Independence",
      description:
        "The fabricated police records branding the Katipunan as mere lawlessness have been rectified. The moral philosophy of Jacinto's Kartilya and Bonifacio's sacrifice launched the nationwide struggle for independence.",
    },
  },

  4: {
    id: 4,
    era: "1898",
    title: "Independence at Kawit",
    location: "Ancestral Mansion & Balcony of Kawit, Cavite (1898)",
    synopsis:
      "Following the Spanish-American naval battle of Manila Bay, General Emilio Aguinaldo returned to the Philippines on May 19, 1898. On the afternoon of June 12, 1898, from the central window of his ancestral home in Kawit, Cavite, Philippine independence was proclaimed. The national flag sewn in Hong Kong was officially unfurled, and the national anthem was played for the first time.",
    objectiveDoc: "Authenticate the June 12 Declaration of Independence",
    objectiveTemporal: "Trace the Road from Alapan to the Malolos Congress",
    subtaskDoc: "Speak with Maestro Julian Felipe & inspect the proclamation",
    subtaskTemporal: "Reconstruct the sequence of 1898 revolutionary milestones",
    documentTitle: "CORRUPTED PROCLAMATION DOCKET: KAWIT DECLARATION",
    documentType: "Spanish & American Diplomatic Archive (1898)",
    documentSubtitle: "Corrupted diplomatic transmission distorting the date, author, and symbols of Philippine Independence",
    witness: {
      name: "Julian Felipe",
      title: "Composer & Patriot",
      era: "1898",
      prompt:
        "“Greetings, traveler of history! In just a few hours, the proclamation will be read from the window of General Aguinaldo's ancestral home. I have rehearsed the San Francisco de Malabon brass band throughout the night. What detail of this historic day do you wish to attest?”",
      choices: [
        {
          id: 1,
          text: "Confirm the author and reader of the Act of Proclamation of Independence.",
          type: "verified",
          response:
            "“Precisely! Don Ambrosio Rianzares Bautista authored the solemn declaration and shall read the Acta de la Proclamación de la Independencia del Pueblo Filipino before the assembled delegates and people!”",
          threat: 0,
          unlocksCodexId: "cdx_act_declaration",
        },
        {
          id: 2,
          text: "Ask if the crowd will be singing Jose Palma's Spanish lyrics ‘Tierra adorada’.",
          type: "caution",
          response:
            "“Lyrics?! Heaven forbid, no! I composed the ‘Marcha Nacional Filipina’ as an instrumental march only days ago at General Aguinaldo's request. There are no lyrics today! Jose Palma's poem ‘Filipinas’ will not be written until late next year!”",
          threat: 15,
        },
        {
          id: 3,
          text: "Ask about the sewing and symbolic design of the new national flag.",
          type: "neutral",
          response:
            "“The sacred banner was hand-sewn in Hong Kong by Marcela Agoncillo, her daughter Lorenza, and Delfina Herbosa de Natividad. The white triangle symbolizes the Katipunan, the three stars signify Luzon, Panay, and Mindanao, and the eight rays represent the eight provinces placed under martial law in 1896!”",
          threat: 0,
        },
      ],
    },
    evidenceCards: [
      {
        id: "ev4_loc_true",
        slot: "location",
        text: "Ancestral Mansion of Emilio Aguinaldo, Kawit, Cavite",
        correct: true,
        citation: "Original Text of Acta de la Proclamación de la Independencia (June 12, 1898)",
      },
      {
        id: "ev4_loc_false",
        slot: "location",
        text: "Barasoain Church Sanctuary, Malolos, Bulacan",
        correct: false,
        citation: "Fabricated Anomaly: Conflating the June 12 declaration with the September 15 Malolos Congress",
      },
      {
        id: "ev4_date_true",
        slot: "date",
        text: "June 12, 1898 (Between 4:00 PM and 5:00 PM)",
        correct: true,
        citation: "Official Proclamation Record under Don Ambrosio Rianzares Bautista",
      },
      {
        id: "ev4_date_false",
        slot: "date",
        text: "September 15, 1898 (Congress Inauguration)",
        correct: false,
        citation: "Fabricated Anomaly: Confusing the Kawit declaration with the Malolos Constitutional Assembly",
      },
      {
        id: "ev4_fig_true",
        slot: "figures",
        text: "Ambrosio Rianzares Bautista & Julian Felipe",
        correct: true,
        citation: "Author-Reader of the Declaration and Composer of the Marcha Nacional Filipina",
      },
      {
        id: "ev4_fig_false",
        slot: "figures",
        text: "Pedro Paterno & Felipe Calderon",
        correct: false,
        citation: "Fabricated Anomaly: Inserting Malolos Constitution framers into the Kawit balcony proclamation",
      },
    ],
    temporalAnchor: {
      id: "t4_1",
      stage: 1,
      date: "May 19, 1898",
      title: "Aguinaldo Returns to Cavite",
      description:
        "Emilio Aguinaldo arrives from Hong Kong aboard the American cutter McCulloch to resume command of the revolutionary forces.",
    },
    temporalCards: [
      {
        id: "t4_4",
        stage: 4,
        date: "September 15, 1898",
        title: "Inauguration of Malolos Congress",
        description:
          "Revolutionary delegates convene at Barasoain Church in Malolos, Bulacan to draft the democratic Malolos Constitution.",
      },
      {
        id: "t4_2",
        stage: 2,
        date: "May 28, 1898",
        title: "The Battle of Alapan",
        description:
          "Filipino revolutionaries defeat Spanish forces in Cavite; the newly sewn Philippine flag receives its first battlefield baptism.",
      },
      {
        id: "t4_3",
        stage: 3,
        date: "June 12, 1898",
        title: "Proclamation of Independence",
        description:
          "Independence is proclaimed at Kawit, Cavite; the Marcha Nacional Filipina is performed and the national flag is officially raised.",
      },
    ],
    summary: {
      title: "CHAPTER 4: INDEPENDENCE AT KAWIT (1898)",
      subtitle: "The Proclamation of the Sovereign Republic",
      description:
        "The historical distortions clouding the birth of the Philippine Republic have been permanently purged. From GOMBURZA's martyrdom in 1872 to Kawit in 1898, the timeline of the Philippine Revolution stands unified and true.",
    },
  },
};

export const ALL_CODEX_ENTRIES: CodexEntry[] = [
  // --- CHAPTER 1 (1872) ---
  {
    id: "cdx_mutiny",
    chapter: 1,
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
    chapter: 1,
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
    chapter: 1,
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
    chapter: 1,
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
    chapter: 1,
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

  // --- CHAPTER 2 (1880s–1892) ---
  {
    id: "cdx_la_solidaridad",
    chapter: 2,
    category: "verified",
    title: "La Solidaridad & The Reform Crusade",
    subtitle: "The journalistic organ of the Propaganda Movement in Spain",
    date: "1889–1895",
    body: [
      "La Solidaridad was founded in Barcelona on February 15, 1889, by Graciano López Jaena, later moving to Madrid under the editorship of Marcelo H. del Pilar. It published fortnightly until November 15, 1895.",
      "Its principal aims were peaceful: Philippine representation in the Spanish Cortes, assimilation as a regular Spanish province, freedom of speech and the press, and legal equality for Filipinos.",
    ],
    citation: "Archives of the Propaganda Movement, National Historical Commission of the Philippines",
  },
  {
    id: "cdx_propaganda_pen_names",
    chapter: 2,
    category: "verified",
    title: "Pen Names of the Ilustrados",
    subtitle: "Literary shields against colonial retaliation",
    date: "1880s–1892",
    body: [
      "To protect their families in the Philippines from friar and police persecution, reformist writers used famous pseudonyms.",
      "Marcelo H. del Pilar wrote as 'Plaridel'; Jose Rizal used 'Dimasalang' and 'Laong Laan'; Mariano Ponce wrote as 'Tikbalang', 'Kalipulako', and 'Naning'; and Antonio Luna wrote as 'Taga-Ilog'.",
    ],
    citation: "Epifanio de los Santos, 'Marcelo H. del Pilar and the Propagandists'",
  },
  {
    id: "cdx_liga_filipina",
    chapter: 2,
    category: "verified",
    title: "La Liga Filipina & Rizal's Deportation",
    subtitle: "The peaceful civic league that preceded the revolution",
    date: "July 3, 1892",
    body: [
      "Upon returning to Manila, Jose Rizal established La Liga Filipina at the home of Doroteo Ongjunco in Tondo on July 3, 1892. Attendees included Andres Bonifacio and Apolinario Mabini.",
      "Just three days later, on July 6, Gov.-Gen. Eulogio Despujol ordered Rizal's arrest. He was deported to Dapitan in Zamboanga, demonstrating to young radicals that legal reform was exhausted.",
    ],
    citation: "Historical Account of La Liga Filipina, Philippine National Archives",
  },
  {
    id: "cdx_anomaly_propaganda_weapons",
    chapter: 2,
    category: "anomaly",
    title: "Fictional Anomaly: Armed Printing Press Infiltration",
    subtitle: "Purged colonial fabrication",
    date: "1889 Disinformation",
    body: [
      "CORRUPTED RECORD: Colonial censors claimed the Barcelona editorial office was manufacturing weapons and smuggling rifle munitions inside newspaper parcels.",
      "HISTORICAL TRUTH: The Propagandists were under-funded scholars and journalists who struggled even to pay printing costs. They strictly advocated peaceful parliamentary reform within the Spanish legal framework.",
    ],
    citation: "Disproven via Spanish Ministry of Overseas Records & Police Dossiers in Madrid",
  },
  {
    id: "cdx_anomaly_bonifacio_solidaridad",
    chapter: 2,
    category: "anomaly",
    title: "Fictional Anomaly: Bonifacio Directorship Myth",
    subtitle: "Purged temporal conflation",
    date: "1889 Disinformation",
    body: [
      "CORRUPTED RECORD: Spurious archives claimed Andres Bonifacio served as chief editor of La Solidaridad in Madrid in 1889.",
      "HISTORICAL TRUTH: Bonifacio never traveled to Europe. In 1889, he worked as a clerk and craftsman in Manila, where he avidly read copies of La Solidaridad smuggled past customs.",
    ],
    citation: "Exposed via Primary Biographies of Andres Bonifacio by Teodoro Agoncillo",
  },

  // --- CHAPTER 3 (1892–1896) ---
  {
    id: "cdx_kkk_founding",
    chapter: 3,
    category: "verified",
    title: "Founding of the Katipunan",
    subtitle: "The secret society born on the night of Rizal's exile",
    date: "July 7, 1892",
    body: [
      "On the night of July 7, 1892, at 72 Calle Azcarraga in Tondo (the home of Deodato Arellano), Andres Bonifacio, Ladislao Diwa, Teodoro Plata, Valentin Diaz, and Deodato Arellano founded the KKK.",
      "Initiates took a blood compact (sanduguan), signing their oaths in their own blood, adopting revolutionary noms de guerre such as Bonifacio's 'Maypag-asa'.",
    ],
    citation: "Teodoro Agoncillo, 'The Revolt of the Masses: The Story of Bonifacio and the Katipunan'",
  },
  {
    id: "cdx_kartilya",
    chapter: 3,
    category: "verified",
    title: "Kartilya ng Katipunan & Emilio Jacinto",
    subtitle: "The moral and ethical philosophy of the Philippine Revolution",
    date: "1896",
    body: [
      "Written by 20-year-old Emilio Jacinto ('Pingkian'), the 'Brains of the Katipunan', the Kartilya consisted of 14 teachings emphasizing honor, charity, equality of all human beings, respect for women, and self-sacrifice for the motherland.",
      "Bonifacio admired Jacinto's work so profoundly that he retired his own 'Decalogue' to make Jacinto's Kartilya the official moral code for all Katipuneros.",
    ],
    citation: "Original Manuscript of the Kartilya, Archivo General Militar de Madrid",
  },
  {
    id: "cdx_cry_pugadlawin",
    chapter: 3,
    category: "verified",
    title: "The Cry of Pugad Lawin & Tearing of Cedulas",
    subtitle: "The open declaration of armed struggle against the Spanish Empire",
    date: "Late August 1896",
    body: [
      "Following the betrayal of the secret society on August 19 by Teodoro Patiño, thousands of Katipuneros assembled in the outskirts of Caloocan / Pugad Lawin.",
      "Bonifacio asked the assembly if they were ready to fight to the end. Tearing their residence certificates (cedulas personales) to pieces, they shouted: 'Mabuhay ang Katipunan! Mabuhay ang Kalayaan!'",
    ],
    citation: "National Historical Commission of the Philippines (NHCP) Historical Markers",
  },
  {
    id: "cdx_anomaly_kkk_bandits",
    chapter: 3,
    category: "anomaly",
    title: "Fictional Anomaly: Colonial Banditry Smear",
    subtitle: "Purged colonial fabrication",
    date: "1896 Disinformation",
    body: [
      "CORRUPTED RECORD: Spanish colonial communiqués labeled the Katipunan as mere 'tulisanes' (highway bandits) motivated solely by plunder and chaos.",
      "HISTORICAL TRUTH: The Katipunan had a sophisticated democratic hierarchy, a Supreme Council, judicial tribunals, and a profound moral charter (the Kartilya) demanding integrity and egalitarian brotherhood.",
    ],
    citation: "Refuted by Katipunan Constitution and Meeting Minutes recovered by historians",
  },
  {
    id: "cdx_anomaly_1898flag_1896",
    chapter: 3,
    category: "anomaly",
    title: "Fictional Anomaly: 1898 National Flag Anachronism",
    subtitle: "Purged visual anachronism",
    date: "1896 Disinformation",
    body: [
      "CORRUPTED RECORD: Popular misrepresentations depict Katipuneros charging at San Juan del Monte in August 1896 under the blue, red, and white Philippine national flag.",
      "HISTORICAL TRUTH: The 1898 national flag did not exist in 1896. Katipuneros fought under the red banners of the KKK—red cloth bearing the white letters K.K.K. or Bonifacio's sun standard.",
    ],
    citation: "Historical Vexillological Registry, National Historical Commission of the Philippines",
  },

  // --- CHAPTER 4 (1898) ---
  {
    id: "cdx_act_declaration",
    chapter: 4,
    category: "verified",
    title: "Acta de la Proclamación de la Independencia",
    subtitle: "The formal reading of Philippine national sovereignty",
    date: "June 12, 1898",
    body: [
      "Written and read in Spanish by Don Ambrosio Rianzares Bautista ('Don Bosyong'), the declaration solemnly proclaimed the independence of the Filipino people from the Spanish Crown.",
      "The ceremony was witnessed by 98 signatories at General Emilio Aguinaldo's ancestral mansion in Kawit, Cavite, including an American army officer, Colonel L. M. Johnson.",
    ],
    citation: "Original Manuscript, Philippine National Library Special Collections",
  },
  {
    id: "cdx_ph_flag_symbols",
    chapter: 4,
    category: "verified",
    title: "The 1898 Philippine National Flag & Symbols",
    subtitle: "The sacred banner crafted in Hong Kong",
    date: "May–June 1898",
    body: [
      "The flag was hand-sewn in Hong Kong by Marcela Mariño de Agoncillo, her seven-year-old daughter Lorenza, and Delfina Herbosa de Natividad (a niece of Jose Rizal).",
      "The white equilateral triangle symbolizes the Katipunan; the three golden five-pointed stars represent Luzon, Panay (the Visayas), and Mindanao; and the eight rays of the golden sun represent the eight provinces placed under martial law in 1896 (Manila, Cavite, Bulacan, Pampanga, Nueva Ecija, Tarlac, Laguna, and Batangas).",
    ],
    citation: "National Historical Commission of the Philippines (NHCP) Official Flag Code",
  },
  {
    id: "cdx_marcha_nacional",
    chapter: 4,
    category: "verified",
    title: "Marcha Nacional Filipina & Julian Felipe",
    subtitle: "The instrumental anthem played at the Kawit proclamation",
    date: "June 12, 1898",
    body: [
      "Composed by Julian Felipe at General Aguinaldo's request, the stirring instrumental anthem was titled 'Marcha Filipina Magdalo' (later 'Marcha Nacional Filipina').",
      "On June 12, 1898, it was performed without lyrics by the San Francisco de Malabon brass band. The lyrics—originally a Spanish poem by Jose Palma titled 'Filipinas'—were not written until August 1899.",
    ],
    citation: "Historical Memoirs of Julian Felipe; NHCP Anthem Registry",
  },
  {
    id: "cdx_anomaly_lyrics_1898",
    chapter: 4,
    category: "anomaly",
    title: "Fictional Anomaly: 1898 Anthem Lyrics Myth",
    subtitle: "Purged chronological distortion",
    date: "1898 Disinformation",
    body: [
      "CORRUPTED RECORD: Certain popular accounts claim the crowds in Kawit sang the lyrics to 'Lupang Hinirang' on June 12, 1898.",
      "HISTORICAL TRUTH: The anthem was purely instrumental on June 12, 1898. Jose Palma did not write the poem 'Filipinas' until August 1899 in Bautista, Pangasinan, and the Tagalog translations came decades later.",
    ],
    citation: "National Historical Commission of the Philippines (NHCP) Scholarly Monographs",
  },
  {
    id: "cdx_anomaly_malolos_kawit",
    chapter: 4,
    category: "anomaly",
    title: "Fictional Anomaly: Malolos Conflation Myth",
    subtitle: "Purged geographic and constitutional distortion",
    date: "1898 Disinformation",
    body: [
      "CORRUPTED RECORD: Confused historical entries assert that Philippine independence was declared inside Barasoain Church in Malolos.",
      "HISTORICAL TRUTH: The declaration occurred on June 12, 1898, from the ancestral window of Aguinaldo's home in Kawit, Cavite. Barasoain Church in Malolos was the venue for the Malolos Congress three months later (September 15, 1898), which drafted the First Philippine Republic Constitution.",
    ],
    citation: "Comparative Constitutional Archives, Barasoain Historical Landmark",
  },
];

// Helper functions for easy chapter retrieval
export function getChapterStory(ch: ChapterId): ChapterStory {
  return CHAPTER_CONFIGS[ch] || CHAPTER_CONFIGS[1];
}

export function getCodexEntries(chapterFilter?: ChapterId | "all"): CodexEntry[] {
  if (!chapterFilter || chapterFilter === "all") {
    return ALL_CODEX_ENTRIES;
  }
  return ALL_CODEX_ENTRIES.filter((e) => e.chapter === chapterFilter);
}

// Chapter 1 legacy exports for backward compatibility
export const CH1_LORE = CHAPTER_CONFIGS[1];
export const CH1_EVIDENCE_CARDS = CHAPTER_CONFIGS[1].evidenceCards;
export const CH1_TEMPORAL_CARDS = [
  CHAPTER_CONFIGS[1].temporalAnchor,
  ...CHAPTER_CONFIGS[1].temporalCards,
];
export const CH1_CODEX_ENTRIES = ALL_CODEX_ENTRIES.filter((e) => e.chapter === 1);
