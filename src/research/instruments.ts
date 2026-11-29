export type LikertScore = 1 | 2 | 3 | 4 | 5

export interface SurveyItem {
  id: string
  scale: 'SUS' | 'CUI'
  prompt: string
  reverseScored?: boolean
}

export interface InstrumentDefinition {
  id: string
  title: string
  instructions: string
  scaleLabels: readonly string[]
  items: readonly SurveyItem[]
}

export const CONSENT_DISCLOSURE = {
  studyCode: 'URDO-RF-2026-001',
  title:
    'SocioQuest: A Digital Educational Timeline Card Game for Learning the Philippine Revolution and Its Continued Use Among First-Year Social Studies Students',
  legalBasis: 'Republic Act No. 10173 (Philippine Data Privacy Act of 2012)',
  summaryPoints: [
    'Participation is completely voluntary; you may pause or withdraw at any time without academic penalty.',
    'Only your researcher-assigned anonymous participant code, pre/post-test responses, gameplay move telemetry (card ID, placement accuracy, response time), and survey ratings are recorded.',
    'No full name, email address, student ID number, or personal contact details are stored by SocioQuest.',
    'Collected data are used solely for undergraduate capstone evaluation and aggregate academic reporting.',
  ],
} as const

export const LIKERT_LABELS_5 = [
  '1 — Strongly Disagree',
  '2 — Disagree',
  '3 — Neutral',
  '4 — Agree',
  '5 — Strongly Agree',
] as const

export const SUS_INSTRUMENT: InstrumentDefinition = {
  id: 'sus-v1',
  title: 'System Usability Scale (SUS)',
  instructions:
    'Rate your agreement with each statement regarding your experience using SocioQuest.',
  scaleLabels: LIKERT_LABELS_5,
  items: [
    {
      id: 'sus-01',
      scale: 'SUS',
      prompt: 'I think that I would like to use SocioQuest frequently.',
    },
    {
      id: 'sus-02',
      scale: 'SUS',
      prompt: 'I found SocioQuest unnecessarily complex.',
      reverseScored: true,
    },
    {
      id: 'sus-03',
      scale: 'SUS',
      prompt: 'I thought SocioQuest was easy to use.',
    },
    {
      id: 'sus-04',
      scale: 'SUS',
      prompt:
        'I think that I would need the support of a technical person to be able to use SocioQuest.',
      reverseScored: true,
    },
    {
      id: 'sus-05',
      scale: 'SUS',
      prompt:
        'I found the various functions in SocioQuest were well integrated.',
    },
    {
      id: 'sus-06',
      scale: 'SUS',
      prompt: 'I thought there was too much inconsistency in SocioQuest.',
      reverseScored: true,
    },
    {
      id: 'sus-07',
      scale: 'SUS',
      prompt:
        'I would imagine that most students would learn to use SocioQuest very quickly.',
    },
    {
      id: 'sus-08',
      scale: 'SUS',
      prompt: 'I found SocioQuest very cumbersome to use.',
      reverseScored: true,
    },
    {
      id: 'sus-09',
      scale: 'SUS',
      prompt: 'I felt very confident using SocioQuest.',
    },
    {
      id: 'sus-10',
      scale: 'SUS',
      prompt:
        'I needed to learn a lot of things before I could get going with SocioQuest.',
      reverseScored: true,
    },
  ],
}

export const CUI_INSTRUMENT: InstrumentDefinition = {
  id: 'cui-v1',
  title: 'Continuance Usage Intention (CUI)',
  instructions:
    'Rate how strongly you intend to keep using SocioQuest to study Philippine history.',
  scaleLabels: LIKERT_LABELS_5,
  items: [
    {
      id: 'cui-01',
      scale: 'CUI',
      prompt:
        'I intend to continue using SocioQuest to review Philippine Revolution chronology rather than stopping after today.',
    },
    {
      id: 'cui-02',
      scale: 'CUI',
      prompt:
        'I plan to play SocioQuest Daily Quest or Chapter Study sessions regularly for my Social Studies coursework.',
    },
    {
      id: 'cui-03',
      scale: 'CUI',
      prompt:
        'Compared with reading plain date lists, I prefer continuing to review historical timelines through SocioQuest.',
    },
    {
      id: 'cui-04',
      scale: 'CUI',
      prompt:
        'I would recommend SocioQuest to fellow first-year Social Studies students for exam and class preparation.',
    },
  ],
}

/**
 * Computes standard 0–100 Brooke SUS score from all 10 SUS items.
 */
export function computeSusScore(responses: Record<string, LikertScore>): number | null {
  let sum = 0
  for (const item of SUS_INSTRUMENT.items) {
    const raw = responses[item.id]
    if (raw === undefined) return null
    sum += item.reverseScored ? 5 - raw : raw - 1
  }
  return sum * 2.5
}

/**
 * Computes mean 1.00–5.00 Continuance Usage Intention score.
 */
export function computeCuiMean(responses: Record<string, LikertScore>): number | null {
  let sum = 0
  for (const item of CUI_INSTRUMENT.items) {
    const raw = responses[item.id]
    if (raw === undefined) return null
    sum += raw
  }
  return Number((sum / CUI_INSTRUMENT.items.length).toFixed(2))
}
