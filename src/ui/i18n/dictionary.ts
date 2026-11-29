export type Locale = 'en' | 'fil'

export interface UiDictionary {
  appName: string
  eraSubtitle: string
  modes: {
    dailyQuest: string
    chapterStudy: string
    versusAi: string
    multiplayer: string
  }
  controls: {
    earlier: string
    later: string
    placeHere: string
    howToPlay: string
    restart: string
    continueBtn: string
    shareResult: string
    copyResearchCode: string
  }
  status: {
    heartsRemaining: string
    correctPlacement: string
    historicalNote: string
    timelineMastered: string
    outOfHearts: string
  }
}

export const DICTIONARY: Record<Locale, UiDictionary> = {
  en: {
    appName: 'SocioQuest',
    eraSubtitle: '1869–1901 Timeline',
    modes: {
      dailyQuest: 'Daily Quest',
      chapterStudy: 'Chapter Study',
      versusAi: 'Vs AI',
      multiplayer: 'Multiplayer',
    },
    controls: {
      earlier: 'Earlier',
      later: 'Later',
      placeHere: 'Place here',
      howToPlay: 'How to Play',
      restart: 'Restart',
      continueBtn: 'Continue',
      shareResult: 'Share Result',
      copyResearchCode: 'Copy Research Code',
    },
    status: {
      heartsRemaining: 'hearts remaining',
      correctPlacement: 'Correct (+1)',
      historicalNote: 'Historical Note',
      timelineMastered: 'Timeline Mastered!',
      outOfHearts: 'Out of Hearts — Archive Completed',
    },
  },
  fil: {
    appName: 'SocioQuest',
    eraSubtitle: 'Kronolohiya 1869–1901',
    modes: {
      dailyQuest: 'Pang-araw-araw',
      chapterStudy: 'Pag-aaral ng Kabanata',
      versusAi: 'Laban sa AI',
      multiplayer: 'Maramihan',
    },
    controls: {
      earlier: 'Mas Maaga',
      later: 'Mas Huli',
      placeHere: 'Ilagay rito',
      howToPlay: 'Paano Maglaro',
      restart: 'Ulitin',
      continueBtn: 'Magpatuloy',
      shareResult: 'Ibahagi ang Resulta',
      copyResearchCode: 'Kopyahin ang Research Code',
    },
    status: {
      heartsRemaining: 'natitirang buhay',
      correctPlacement: 'Tama (+1)',
      historicalNote: 'Talang Pangkasaysayan',
      timelineMastered: 'Natapos ang Kronolohiya!',
      outOfHearts: 'Naubos ang Buhay — Natapos ang Sesyon',
    },
  },
}
