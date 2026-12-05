const SPECIALITIES = [
  "General physician",
  "Gynecologist",
  "Dermatologist",
  "Pediatricians",
  "Neurologist",
  "Gastroenterologist",
];

const EMERGENCY_TERMS = [
  "chest pain",
  "difficulty breathing",
  "shortness of breath",
  "unconscious",
  "seizure",
  "stroke",
  "slurred speech",
  "one side weakness",
  "severe bleeding",
  "suicidal",
];

const SPECIALTY_KEYWORDS = [
  {
    speciality: "Neurologist",
    keywords: [
      "migraine",
      "headache",
      "seizure",
      "dizzy",
      "dizziness",
      "vertigo",
      "numbness",
      "tingling",
      "tremor",
      "nerve",
      "memory",
      "weakness",
    ],
  },
  {
    speciality: "Gastroenterologist",
    keywords: [
      "stomach",
      "abdomen",
      "abdominal",
      "acidity",
      "reflux",
      "heartburn",
      "nausea",
      "vomiting",
      "diarrhea",
      "constipation",
      "bloating",
      "liver",
      "ulcer",
      "gastric",
    ],
  },
  {
    speciality: "Dermatologist",
    keywords: [
      "skin",
      "rash",
      "itch",
      "itching",
      "acne",
      "eczema",
      "psoriasis",
      "hair loss",
      "dandruff",
      "nail",
      "hives",
      "spot",
      "lesion",
    ],
  },
  {
    speciality: "Gynecologist",
    keywords: [
      "period",
      "menstrual",
      "pcos",
      "pcod",
      "pregnancy",
      "pregnant",
      "pelvic",
      "cramp",
      "vaginal",
      "ovary",
      "prenatal",
    ],
  },
  {
    speciality: "Pediatricians",
    keywords: [
      "child",
      "baby",
      "infant",
      "toddler",
      "kid",
      "pediatric",
      "vaccination",
      "newborn",
      "son",
      "daughter",
    ],
  },
];

function getAiEndpointConfig() {
  if (process.env.GROQ_API_KEY) {
    return {
      provider: "groq",
      apiKey: process.env.GROQ_API_KEY,
      url: "https://api.groq.com/openai/v1/chat/completions",
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: "gemini",
      apiKey: process.env.GEMINI_API_KEY,
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    };
  }
  return null;
}

async function callChatCompletion({
  messages,
  tools = null,
  jsonMode = true,
  temperature = 0.2,
}) {
  const cfg = getAiEndpointConfig();
  if (!cfg) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    const body = {
      model: cfg.model,
      messages,
      temperature,
    };
    if (tools?.length) {
      body.tools = tools;
      body.tool_choice = "auto";
    } else if (jsonMode) {
      body.response_format = { type: "json_object" };
    }

    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const data = await res.json();
    return {
      provider: cfg.provider,
      model: cfg.model,
      message: data?.choices?.[0]?.message || null,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function safeParseJson(text) {
  if (!text || typeof text !== "string") return null;
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

function deterministicSpecialty(text) {
  const lower = (text || "").toLowerCase();
  const emergencyHit = EMERGENCY_TERMS.find((term) => lower.includes(term));

  let bestSpeciality = "General physician";
  let bestScore = 0;

  for (const entry of SPECIALTY_KEYWORDS) {
    const hits = entry.keywords.reduce(
      (sum, kw) => sum + (lower.includes(kw) ? 1 : 0),
      0,
    );
    if (hits > bestScore) {
      bestScore = hits;
      bestSpeciality = entry.speciality;
    }
  }

  return {
    urgency: emergencyHit ? "urgent" : bestScore > 0 ? "soon" : "routine",
    redFlagAlert: emergencyHit
      ? `Symptoms mentioning "${emergencyHit}" can require urgent in-person emergency care. Please seek emergency services immediately if severe.`
      : "",
    recommendedSpeciality: bestSpeciality,
  };
}

/**
 * Grounded symptom triage with OpenAI-compatible tool calling against live MongoDB doctors,
 * falling back cleanly to deterministic clinical keyword matching when no LLM key is set.
 */
export async function runSymptomTriage({
  symptomsText,
  maxFees = null,
  searchDoctorsFn,
}) {
  const baseline = deterministicSpecialty(symptomsText);
  const tools = [
    {
      type: "function",
      function: {
        name: "search_available_doctors",
        description:
          "Query Epione's live MongoDB directory for available doctors by speciality and optional fee ceiling.",
        parameters: {
          type: "object",
          properties: {
            speciality: {
              type: "string",
              enum: SPECIALITIES,
            },
            maxFees: {
              type: "number",
              description: "Optional maximum consultation fee in INR",
            },
          },
          required: ["speciality"],
        },
      },
    },
  ];

  const messages = [
    {
      role: "system",
      content: `You are Epione Clinical Intake Triage Assistant.
Always call search_available_doctors with the best matching speciality from: ${SPECIALITIES.join(", ")}.
Never invent doctor names, fees, or diagnoses.
After calling the tool, respond ONLY in valid JSON matching:
{
  "urgency": "routine" | "soon" | "urgent",
  "redFlagAlert": "string (empty if routine/soon)",
  "recommendedSpeciality": "one of the 6 valid specialities",
  "reasoning": "1-2 concise sentences explaining why this department fits",
  "intakeQuestions": ["short follow-up question 1", "short follow-up question 2"],
  "disclaimer": "Educational triage guidance only — consult a licensed clinician."
}`,
    },
    {
      role: "user",
      content: `Patient symptoms: ${symptomsText}${maxFees ? `\nBudget cap: INR ${maxFees}` : ""}`,
    },
  ];

  let toolDoctors = null;
  let aiPayload = null;
  let engine = "clinical-rules";

  const first = await callChatCompletion({ messages, tools, jsonMode: false });
  if (first?.message?.tool_calls?.length) {
    messages.push(first.message);
    for (const tc of first.message.tool_calls) {
      let args = {};
      try {
        args = JSON.parse(tc.function.arguments || "{}");
      } catch {
        args = {};
      }
      const speciality = SPECIALITIES.includes(args.speciality)
        ? args.speciality
        : baseline.recommendedSpeciality;
      toolDoctors = await searchDoctorsFn({
        speciality,
        maxFees: args.maxFees ?? maxFees,
      });
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(toolDoctors),
      });
    }

    const second = await callChatCompletion({
      messages,
      tools: null,
      jsonMode: true,
    });
    const parsed = safeParseJson(second?.message?.content);
    if (parsed) {
      aiPayload = parsed;
      engine = `${first.provider}:${first.model}`;
    }
  } else if (first?.message?.content) {
    const parsed = safeParseJson(first.message.content);
    if (parsed) {
      aiPayload = parsed;
      engine = `${first.provider}:${first.model}`;
    }
  }

  const chosenSpeciality = SPECIALITIES.includes(
    aiPayload?.recommendedSpeciality,
  )
    ? aiPayload.recommendedSpeciality
    : baseline.recommendedSpeciality;

  if (!toolDoctors) {
    toolDoctors = await searchDoctorsFn({
      speciality: chosenSpeciality,
      maxFees,
    });
  }

  const urgentOverride =
    baseline.urgency === "urgent" || aiPayload?.urgency === "urgent";

  return {
    engine,
    urgency: urgentOverride ? "urgent" : aiPayload?.urgency || baseline.urgency,
    redFlagAlert:
      baseline.redFlagAlert || aiPayload?.redFlagAlert || "",
    recommendedSpeciality: chosenSpeciality,
    reasoning:
      aiPayload?.reasoning ||
      `Based on your reported symptoms, a ${chosenSpeciality} consultation is the primary clinical match.`,
    intakeQuestions: Array.isArray(aiPayload?.intakeQuestions)
      ? aiPayload.intakeQuestions.slice(0, 3)
      : [
          "When did these symptoms start, and have they worsened?",
          "Are you currently taking any medications or known to have allergies?",
        ],
    disclaimer:
      aiPayload?.disclaimer ||
      "Triage guidance helps route your booking and is not a medical diagnosis.",
    matchedDoctors: toolDoctors,
  };
}

/**
 * Extracts live structured clinical cues from ongoing consultation transcript lines.
 */
export async function extractLiveScribeInsights({ transcriptLines = [] }) {
  const joined = transcriptLines
    .map((line) => `${line.speaker || "Note"}: ${line.text}`)
    .join("\n")
    .trim();

  if (!joined) {
    return {
      engine: "idle",
      chiefComplaint: "Listening for consultation dialogue...",
      symptoms: [],
      allergiesOrMeds: [],
      followUpQuestions: [
        "Ask about symptom onset, severity, and triggers.",
        "Confirm active medications and drug allergies.",
      ],
    };
  }

  const ai = await callChatCompletion({
    messages: [
      {
        role: "system",
        content: `You are an AI Clinical Scribe assisting a doctor during a live tele-consultation.
Extract concise structured cues from the partial transcript. Respond ONLY in JSON:
{
  "chiefComplaint": "short phrase",
  "symptoms": ["symptom 1", "symptom 2"],
  "allergiesOrMeds": ["noted allergy or current medication"],
  "followUpQuestions": ["concise clinical follow-up question 1", "question 2"]
}`,
      },
      { role: "user", content: joined.slice(-4000) },
    ],
    jsonMode: true,
    temperature: 0.15,
  });

  const parsed = safeParseJson(ai?.message?.content);
  if (parsed) {
    return {
      engine: `${ai.provider}:${ai.model}`,
      chiefComplaint: parsed.chiefComplaint || "Active clinical discussion",
      symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms.slice(0, 6) : [],
      allergiesOrMeds: Array.isArray(parsed.allergiesOrMeds)
        ? parsed.allergiesOrMeds.slice(0, 5)
        : [],
      followUpQuestions: Array.isArray(parsed.followUpQuestions)
        ? parsed.followUpQuestions.slice(0, 3)
        : [],
    };
  }

  const lower = joined.toLowerCase();
  const symptomTerms = [
    "fever",
    "pain",
    "headache",
    "cough",
    "rash",
    "nausea",
    "dizziness",
    "fatigue",
    "acidity",
    "migraine",
    "swelling",
    "coughing",
  ].filter((t) => lower.includes(t));

  const medMatches = joined.match(/\b[A-Za-z]{4,}\s*\d+\s*(mg|ml|mcg)\b/gi) || [];

  return {
    engine: "clinical-rules",
    chiefComplaint:
      transcriptLines[0]?.text?.slice(0, 90) || "Consultation in progress",
    symptoms: symptomTerms,
    allergiesOrMeds: [...new Set(medMatches)].slice(0, 5),
    followUpQuestions: [
      "Confirm exact duration and progression of primary symptom.",
      "Verify known drug allergies before finalizing prescription.",
    ],
  };
}

/**
 * Generates structured SOAP clinical summary + prescription table + patient checklist.
 */
export async function distillSoapAndPrescription({
  transcriptLines = [],
  doctorNotes = "",
  patientInfo = {},
  doctorInfo = {},
}) {
  const transcriptText = transcriptLines
    .map((line) => `${line.speaker || "Speaker"}: ${line.text}`)
    .join("\n")
    .trim();

  const sourceMaterial = [
    transcriptText ? `TRANSCRIPT:\n${transcriptText}` : "",
    doctorNotes ? `DOCTOR SHORTHAND NOTES:\n${doctorNotes}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  if (!sourceMaterial) {
    return {
      engine: "clinical-rules",
      soap: {
        subjective: "Outpatient consultation completed.",
        objective: "Reviewed remotely by attending clinician.",
        assessment: "Clinical evaluation recorded.",
        plan: "Follow routine monitoring and reach out if symptoms persist.",
      },
      prescription: [],
      patientChecklist: [
        "Follow clinician guidance provided during your visit.",
        "Return or message in thread within 48 hours if symptoms escalate.",
      ],
      redFlags: ["Seek urgent care for severe chest pain, breathing trouble, or fainting."],
      followUpDays: 7,
    };
  }

  const ai = await callChatCompletion({
    messages: [
      {
        role: "system",
        content: `Convert the consultation transcript and doctor notes into a clean clinical summary.
Do NOT invent medications not implied or mentioned. If none mentioned, return prescription: [].
Respond ONLY in valid JSON:
{
  "soap": {
    "subjective": "concise patient complaints & history",
    "objective": "vitals / observed cues",
    "assessment": "working impression",
    "plan": "treatment & follow-up plan"
  },
  "prescription": [
    { "medicine": "Name", "dosage": "500 mg", "frequency": "Twice daily", "duration": "5 days", "instructions": "After meals" }
  ],
  "patientChecklist": ["plain-English daily instruction 1", "instruction 2"],
  "redFlags": ["symptom warning sign to return immediately"],
  "followUpDays": 7
}`,
      },
      {
        role: "user",
        content: `Patient: ${patientInfo.name || "Patient"} | Clinician: ${doctorInfo.name || "Doctor"} (${doctorInfo.speciality || ""})\n\n${sourceMaterial.slice(-6000)}`,
      },
    ],
    jsonMode: true,
    temperature: 0.15,
  });

  const parsed = safeParseJson(ai?.message?.content);
  if (parsed?.soap) {
    return {
      engine: `${ai.provider}:${ai.model}`,
      soap: parsed.soap,
      prescription: Array.isArray(parsed.prescription) ? parsed.prescription : [],
      patientChecklist: Array.isArray(parsed.patientChecklist)
        ? parsed.patientChecklist
        : [],
      redFlags: Array.isArray(parsed.redFlags) ? parsed.redFlags : [],
      followUpDays: Number(parsed.followUpDays) || 7,
    };
  }

  const medRegex =
    /\b([A-Z][a-zA-Z0-9-]{2,})\s+(\d+\s*(?:mg|ml|mcg|g))\b(?:\s*(once daily|twice daily|thrice daily|OD|BD|TDS|HS))?/gi;
  const rx = [];
  let match;
  while ((match = medRegex.exec(sourceMaterial)) !== null && rx.length < 6) {
    rx.push({
      medicine: match[1],
      dosage: match[2],
      frequency: match[3] || "As directed",
      duration: "5 days",
      instructions: "Take after food unless advised otherwise",
    });
  }

  return {
    engine: "clinical-rules",
    soap: {
      subjective:
        transcriptText.split("\n")[0]?.slice(0, 220) ||
        doctorNotes.slice(0, 220) ||
        "Patient evaluated during tele-consultation.",
      objective: "Video/audio assessment and clinical discussion conducted.",
      assessment: doctorNotes
        ? doctorNotes.slice(0, 200)
        : "Symptoms evaluated; conservative outpatient regimen outlined.",
      plan: rx.length
        ? `Prescribed ${rx.map((r) => `${r.medicine} ${r.dosage}`).join(", ")}. Follow up in 7 days.`
        : "Supportive care and symptom monitoring; schedule follow-up if unresolved.",
    },
    prescription: rx,
    patientChecklist: rx.length
      ? rx.map(
          (r) => `Take ${r.medicine} (${r.dosage}) — ${r.frequency}, ${r.instructions}.`,
        )
      : ["Monitor symptoms daily and hydrate adequately."],
    redFlags: [
      "Seek immediate emergency care if fever spikes above 103 F, breathing difficulty develops, or pain worsens rapidly.",
    ],
    followUpDays: 7,
  };
}

/**
 * Generates a concise longitudinal clinical brief from a patient's prior clinic appointments.
 */
export async function summarizePatientHistory({ pastAppointments = [] }) {
  if (!pastAppointments.length) {
    return {
      totalPriorVisits: 0,
      briefBullets: [
        "First recorded visit with Epione clinic — no prior consultation notes on file.",
      ],
    };
  }

  const condensed = pastAppointments
    .slice(0, 5)
    .map(
      (a) =>
        `Date ${a.slotDate} (${a.docData?.speciality || "Clinic"}): ${
          a.clinicalSummary?.soap?.assessment ||
          a.triageSummary?.reason ||
          (a.isCompleted ? "Completed visit" : "Scheduled visit")
        }${
          a.clinicalSummary?.prescription?.length
            ? ` | Rx: ${a.clinicalSummary.prescription.map((p) => p.medicine).join(", ")}`
            : ""
        }`,
    );

  const ai = await callChatCompletion({
    messages: [
      {
        role: "system",
        content: `Summarize a patient's prior clinic visits into 3 concise doctor-facing bullet points. Respond ONLY in JSON: { "briefBullets": ["...", "..."] }`,
      },
      { role: "user", content: condensed.join("\n") },
    ],
    jsonMode: true,
    temperature: 0.1,
  });

  const parsed = safeParseJson(ai?.message?.content);
  return {
    totalPriorVisits: pastAppointments.length,
    briefBullets:
      Array.isArray(parsed?.briefBullets) && parsed.briefBullets.length
        ? parsed.briefBullets.slice(0, 4)
        : condensed.slice(0, 3),
  };
}
