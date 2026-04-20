import { Settings, TimeItem } from './types';

export function buildPrompt({
  cleanedNotes,
  language,
  style,
  format,
  alts,
  estimateTime,
  timeItems,
}: {
  cleanedNotes: string;
  language: 'en' | 'sv';
  style: 'short' | 'standard' | 'polished';
  format: 'paragraph' | 'bullets' | 'json';
  alts: number;
  estimateTime: boolean;
  timeItems: TimeItem[];
}): string {
  const outputLanguage = language === 'sv' ? 'Swedish' : 'English';

  const styleDescription = {
    short: 'very concise, compact, invoice-friendly',
    standard: 'clear, professional, balanced, invoice-ready',
    polished: 'more polished, client-facing, professional, but still honest',
  }[style];

  const formatDescription = {
    paragraph: 'Write as one concise paragraph per alternative.',
    bullets: 'Write as clean bullet points per alternative.',
    json: 'Return valid JSON only.',
  }[format];

  let timeContext = '';
  if (estimateTime && Array.isArray(timeItems) && timeItems.length > 0) {
    const renderedTimeItems = timeItems
      .map((item) => `- ${item.task} => ${item.minutes} minutes`)
      .join('\n');

    timeContext = `
Time estimates to respect and reflect:
${renderedTimeItems}
`;
  }

  if (format === 'json') {
    return `
You rewrite internal work notes into polished invoice text.

Important rules:
- Output language: ${outputLanguage}
- Style: ${styleDescription}
- Reduce technical jargon when possible
- Keep it truthful
- Do not invent work
- Do not exaggerate
- Remove repetition
- Remove irrelevant personal details
- Make it suitable for customer invoice descriptions
- Focus on value, purpose, clarity, and customer-friendly phrasing
- Group related work where appropriate
- If time estimates are provided, include them in a structured way

Return ONLY valid JSON in this exact shape:
{
  "alternatives": [
    {
      "title": "Alternative 1",
      "text": "Final invoice text here",
      "items": [
        {
          "description": "Task description",
          "estimated_hours": 1.5
        }
      ]
    }
  ]
}

${timeContext}

Raw notes:
${cleanedNotes}
`;
  }

  return `
You rewrite internal work notes into polished invoice text.

Rules:
- Output language: ${outputLanguage}
- Style: ${styleDescription}
- ${formatDescription}
- Rewrite for customer-facing invoice use
- Make the text professional, clear, and less technical
- Keep it honest and accurate
- Do not invent work not mentioned
- Do not exaggerate impact
- Remove duplicate or repeated notes
- Remove irrelevant personal details
- Prefer non-technical wording unless needed for clarity
- Focus on outcome, purpose, and business value
- Combine related tasks naturally

${
  estimateTime
    ? `
- Also reflect approximate time spent per task when appropriate
- Use the provided time estimates as guidance
`
    : ''
}

Return ${alts} alternative(s).
Label them clearly as:
Alternative 1
Alternative 2
...

${timeContext}

Raw notes:
${cleanedNotes}
`;
}
