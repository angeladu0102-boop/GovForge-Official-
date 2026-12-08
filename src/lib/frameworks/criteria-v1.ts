// Framework criteria v1: the ONLY criteria the AI may cite (Workstream 2, Decision 013).
// Versioned: never edit an entry's meaning in place; add criteria-v2 instead, so old
// assessments keep pointing at what they actually cited.
//
// Sources confirmed on the official pages on Dec 8, 2026; all 8 entries verified by
// Ang against the source on Dec 8, 2026. New entries start `verified: false`.
// Links jump to the exact article/section (anchors #art_N and #ssec:<function>), checked on the
// official pages on Dec 8, 2026: each anchor sits on the matching heading.
// Tags mean "relevant framework criterion", never a legal classification (D4).

export const CRITERIA_VERSION = "criteria-v1";

export type Framework = "EU AI Act" | "NIST AI RMF";

export type Criterion = {
  id: string;
  framework: Framework;
  /** Short tag text shown on the risk card. */
  label: string;
  /** Where in the source, exactly as the source names it. */
  locator: string;
  /** Official source the tag links to. */
  url: string;
  /** Plain-language guide for the AI: when this criterion is relevant. */
  whenRelevant: string;
  /** Ang sets this to true after checking locator + url against the source. */
  verified: boolean;
};

const EU_AI_ACT_URL = "https://eur-lex.europa.eu/eli/reg/2024/1689/oj";
const NIST_CORE_URL = "https://airc.nist.gov/airmf-resources/airmf/5-sec-core/";

export const CRITERIA: readonly Criterion[] = [
  // --- EU AI Act: Regulation (EU) 2024/1689, Official Journal text -------------
  {
    id: "EU-AIA-PROHIBITED",
    framework: "EU AI Act",
    label: "EU AI Act · Prohibited practices",
    locator: "Article 5, Prohibited AI practices",
    url: `${EU_AI_ACT_URL}#art_5`,
    whenRelevant:
      "The purpose suggests a practice the Act bans outright, such as manipulating people, social scoring, or inferring emotions of employees at work.",
    verified: true,
  },
  {
    id: "EU-AIA-HIGH-RISK",
    framework: "EU AI Act",
    label: "EU AI Act · High-risk classification",
    locator: "Article 6, Classification rules for high-risk AI systems (refers to Annex III)",
    url: `${EU_AI_ACT_URL}#art_6`,
    whenRelevant:
      "The tool makes or drives decisions about people in areas such as hiring and managing staff, education, credit, or access to essential services.",
    verified: true,
  },
  {
    id: "EU-AIA-TRANSPARENCY",
    framework: "EU AI Act",
    label: "EU AI Act · Transparency obligations",
    locator: "Article 50, Transparency obligations for providers and deployers of certain AI systems",
    url: `${EU_AI_ACT_URL}#art_50`,
    whenRelevant:
      "People interact with the AI directly (for example a chatbot), or it generates text, images, audio or video that others see.",
    verified: true,
  },
  {
    id: "EU-AIA-AI-LITERACY",
    framework: "EU AI Act",
    label: "EU AI Act · AI literacy",
    locator: "Article 4, AI literacy",
    url: `${EU_AI_ACT_URL}#art_4`,
    whenRelevant:
      "Staff use the tool and need training on its limits and risks; relevant to almost every deployed tool.",
    verified: true,
  },

  // --- NIST AI RMF 1.0 (NIST AI 100-1), Section 5 "AI RMF Core" -----------------
  {
    id: "NIST-GOVERN",
    framework: "NIST AI RMF",
    label: "NIST AI RMF · Govern",
    locator: "Section 5.1, Govern",
    url: `${NIST_CORE_URL}#ssec:govern`,
    whenRelevant:
      "Controls about policies, ownership, accountability, approval and staff training for the tool.",
    verified: true,
  },
  {
    id: "NIST-MAP",
    framework: "NIST AI RMF",
    label: "NIST AI RMF · Map",
    locator: "Section 5.2, Map",
    url: `${NIST_CORE_URL}#ssec:map`,
    whenRelevant:
      "Reasons about context: what the tool is used for, who is affected, and what data goes in.",
    verified: true,
  },
  {
    id: "NIST-MEASURE",
    framework: "NIST AI RMF",
    label: "NIST AI RMF · Measure",
    locator: "Section 5.3, Measure",
    url: `${NIST_CORE_URL}#ssec:measure`,
    whenRelevant:
      "Controls about testing, checking output quality or accuracy, and monitoring the tool over time.",
    verified: true,
  },
  {
    id: "NIST-MANAGE",
    framework: "NIST AI RMF",
    label: "NIST AI RMF · Manage",
    locator: "Section 5.4, Manage",
    url: `${NIST_CORE_URL}#ssec:manage`,
    whenRelevant:
      "Controls that respond to a risk: restricting data, changing plans or settings, incident response, or stopping use.",
    verified: true,
  },
] as const;

export const CRITERIA_IDS = CRITERIA.map((c) => c.id) as [string, ...string[]];

export function findCriterion(id: string): Criterion | undefined {
  return CRITERIA.find((c) => c.id === id);
}
