// The current text and framework tags of the 5 demo sample tools (Decision 015).
// Same content as migration 006, which seeds new sandboxes; demo.test.ts checks the two match.
// The app shows these for any pre-written sample ("demo-sample" rows), so an older sandbox
// looks the same as a new one even before the migration has run.
export type CitedText = { text: string; criteria: string[] };
export type DemoSample = { name: string; reasons: CitedText[]; controls: CitedText[] };

export const DEMO_SAMPLE_MODEL = "demo-sample";

export const DEMO_SAMPLES: DemoSample[] = [
  {
    name: "Canva AI",
    reasons: [
      { text: "Only public brand assets and published photos go into the tool", criteria: ["NIST-MAP"] },
      { text: "Generated images are posted publicly, so others see AI-made content", criteria: ["EU-AIA-TRANSPARENCY", "NIST-MAP"] },
      { text: "No customer, employee or client information is involved", criteria: ["NIST-MAP"] },
    ],
    controls: [
      { text: "Keep a short list of approved inputs: public brand assets only", criteria: ["NIST-MANAGE"] },
      { text: "Check generated images for trademark or likeness issues before publishing", criteria: ["NIST-MEASURE", "EU-AIA-TRANSPARENCY"] },
      { text: "Train the design team on its limits and on labeling AI images", criteria: ["EU-AIA-AI-LITERACY", "NIST-GOVERN"] },
    ],
  },
  {
    name: "Microsoft 365 Copilot",
    reasons: [
      { text: "Copilot can surface any file a user can open, so overshared folders become visible", criteria: ["NIST-MAP"] },
      { text: "Meeting recaps and email summaries include employee personal data", criteria: ["NIST-MAP"] },
      { text: "Data stays in the company tenant under the existing Microsoft agreement", criteria: ["NIST-GOVERN"] },
    ],
    controls: [
      { text: "Review SharePoint and OneDrive sharing before rollout to fix overshared files", criteria: ["NIST-MANAGE"] },
      { text: "Apply sensitivity labels to HR and finance folders", criteria: ["NIST-MANAGE", "NIST-GOVERN"] },
      { text: "Train staff to check recaps and drafts before sending them", criteria: ["EU-AIA-AI-LITERACY", "NIST-GOVERN"] },
    ],
  },
  {
    name: "GitHub Copilot",
    reasons: [
      { text: "Proprietary source code is sent to the service to generate suggestions", criteria: ["NIST-MAP"] },
      { text: "Suggestions can include insecure patterns or code with license obligations", criteria: ["NIST-MAP"] },
      { text: "A business plan can exclude prompts and code from model training", criteria: ["NIST-MANAGE"] },
    ],
    controls: [
      { text: "Use the Business plan with prompt and code retention turned off", criteria: ["NIST-MANAGE"] },
      { text: "Keep code review and security scanning required before merge", criteria: ["NIST-MEASURE"] },
      { text: "Train developers to check AI suggestions for security and licensing issues", criteria: ["EU-AIA-AI-LITERACY", "NIST-GOVERN"] },
    ],
  },
  {
    name: "Otter.ai",
    reasons: [
      { text: "Full recordings of client calls include financial details and personal data", criteria: ["NIST-MAP"] },
      { text: "Clients may not have agreed to being recorded or transcribed by a third party", criteria: ["NIST-MAP"] },
      { text: "Transcripts can be shared by link outside the company", criteria: ["NIST-MAP"] },
    ],
    controls: [
      { text: "Get client consent before recording and note it in the call record", criteria: ["NIST-GOVERN"] },
      { text: "Use an enterprise plan with single sign-on and admin control of sharing", criteria: ["NIST-MANAGE"] },
      { text: "Train account managers on consent and what not to record", criteria: ["EU-AIA-AI-LITERACY", "NIST-GOVERN"] },
    ],
  },
  {
    name: "ChatGPT",
    reasons: [
      { text: "Client contract terms go into personal accounts the company cannot see or control", criteria: ["NIST-MAP"] },
      { text: "Free accounts may use conversations to improve models unless settings are changed", criteria: ["NIST-MAP"] },
      { text: "There is no record of what was shared or by whom", criteria: ["NIST-GOVERN"] },
    ],
    controls: [
      { text: "Move this use to a company-managed ChatGPT Enterprise or Team workspace", criteria: ["NIST-MANAGE"] },
      { text: "Ban client confidential information in personal AI accounts in the AI use policy", criteria: ["NIST-GOVERN"] },
      { text: "Train legal and sales staff on what can and cannot be pasted", criteria: ["EU-AIA-AI-LITERACY", "NIST-GOVERN"] },
    ],
  },
];

export function findDemoSample(name: string): DemoSample | undefined {
  return DEMO_SAMPLES.find((s) => s.name === name);
}
