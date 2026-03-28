import {SYSTEM_PROMPT, EXTENSION_PROMPT_TEMPLATE} from '../constants/prompts';

export interface IntentEvaluation {
  assessment: 'purposeful' | 'passive' | 'mixed';
  suggested_minutes: number;
  reflection: string;
  reasoning: string;
}

export interface ExtensionEvaluation {
  granted: boolean;
  additional_minutes: number;
  reflection: string;
}

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-20250514';

export async function evaluateIntent(
  apiKey: string,
  appName: string,
  userPurpose: string,
  userContext: string,
  strictness: 'gentle' | 'balanced' | 'focused' = 'balanced',
): Promise<IntentEvaluation> {
  const now = new Date();
  const timeOfDay = now.toLocaleTimeString();
  const dayOfWeek = now.toLocaleDateString('en-US', {weekday: 'long'});
  const hour = now.getHours();

  let strictnessNote = '';
  if (strictness === 'gentle') {
    strictnessNote =
      '\nNote: User has chosen "gentle" mode. Always grant access warmly, keep reflections light.';
  } else if (strictness === 'focused') {
    strictnessNote =
      '\nNote: User has chosen "focused" mode. Be more conservative with time suggestions — lean toward shorter sessions.';
  }

  let toneNote = '';
  if (hour >= 0 && hour < 5) {
    toneNote =
      "\nIt's late at night. Be extra soft and non-judgmental. No comments about sleep or staying up late.";
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 300,
      system: SYSTEM_PROMPT + strictnessNote + toneNote,
      messages: [
        {
          role: 'user',
          content: `App: ${appName}\nUser's stated purpose: "${userPurpose}"\nUser context: ${userContext || 'None provided'}\nTime of day: ${timeOfDay}\nDay: ${dayOfWeek}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Claude API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const text = data.content[0].text;

  try {
    return JSON.parse(text) as IntentEvaluation;
  } catch {
    return {
      assessment: 'mixed',
      suggested_minutes: 10,
      reflection: "Let's be intentional with this one.",
      reasoning: 'Default suggestion while AI processes your intent.',
    };
  }
}

export async function evaluateExtension(
  apiKey: string,
  appName: string,
  originalMinutes: number,
  originalPurpose: string,
  extensionReason: string,
): Promise<ExtensionEvaluation> {
  const prompt = EXTENSION_PROMPT_TEMPLATE(
    appName,
    originalMinutes,
    originalPurpose,
    extensionReason,
  );

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 200,
      system: SYSTEM_PROMPT,
      messages: [{role: 'user', content: prompt}],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status}`);
  }

  const data = await response.json();
  try {
    return JSON.parse(data.content[0].text) as ExtensionEvaluation;
  } catch {
    return {
      granted: true,
      additional_minutes: 5,
      reflection: 'A few more minutes — make them count.',
    };
  }
}

export async function generateWeeklyReflection(
  apiKey: string,
  weeklyData: object,
): Promise<{reflection: string; suggestion: string}> {
  const prompt = `Here is a summary of the user's MindGate usage this week:\n\n${JSON.stringify(weeklyData, null, 2)}\n\nGenerate a brief, warm weekly reflection (3-4 sentences max). Notice patterns without judging them. If there's a positive trend, celebrate it. If there's a concerning pattern (e.g., all sessions are "bored" at 2am), gently name it.\n\nRespond with JSON:\n{\n  "reflection": "<your reflection>",\n  "suggestion": "<one small, actionable suggestion>"\n}`;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages: [{role: 'user', content: prompt}],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status}`);
  }

  const data = await response.json();
  try {
    return JSON.parse(data.content[0].text);
  } catch {
    return {
      reflection: 'Keep showing up with intention — that alone is progress.',
      suggestion: 'Try setting a specific goal before opening social media tomorrow.',
    };
  }
}
