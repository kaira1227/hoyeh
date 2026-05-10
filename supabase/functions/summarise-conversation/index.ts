import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

function normalizePreferredLanguage(lang?: string | null) {
  const cleaned = (lang ?? 'en').trim().toLowerCase()

  if (cleaned === 'english') return 'en'
  if (cleaned === 'chinese') return 'zh'
  if (cleaned === 'mandarin') return 'zh'
  if (cleaned === 'malay') return 'ms'
  if (cleaned === 'tamil') return 'ta'

  if (['en', 'zh', 'ms', 'ta'].includes(cleaned)) return cleaned

  return 'en'
}

function fallbackResult(errorMessage?: string) {
  return {
    summary: 'Senior completed a check-in. Manual review recommended.',
    staff_narrative:
      'Senior completed a check-in. AAC staff should manually review the transcript and audio if needed.',
    key_complaints: ['manual review'],
    flags: ['manual review'],
    severity: 'low',
    suggested_services: ['Routine AAC monitoring'],
    reply_to_senior:
      'Thank you for sharing. I have sent your check-in to AAC staff.',
    error: errorMessage ?? null,
  }
}

function extractJsonObject(text: string) {
  const cleaned = text
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim()

  const firstBrace = cleaned.indexOf('{')
  const lastBrace = cleaned.lastIndexOf('}')

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('SEA-LION did not return a JSON object')
  }

  const jsonText = cleaned.slice(firstBrace, lastBrace + 1)
  return JSON.parse(jsonText)
}

serve(async (req) => {
  try {
    const { transcript, preferredLanguage } = await req.json()

    const seaLionApiKey = Deno.env.get('SEALION_API_KEY')

    if (!seaLionApiKey) {
      throw new Error('Missing SEALION_API_KEY')
    }

    const language = normalizePreferredLanguage(preferredLanguage)

    const languageInstruction =
      language === 'zh'
        ? 'The senior prefers Mandarin Chinese. Interpret the transcript as Mandarin or Singapore Chinese. Reply to the senior in Chinese. Write all AAC staff-facing fields in English.'
        : 'The senior prefers English. Interpret the transcript as Singapore English or Singlish. Do not translate to another language. Common Singlish terms include lah, leh, lor, sian, shag, jialat, chialat, kaypoh, makan, paiseh, alamak, shiok, bo bian. Reply to the senior in simple English.'

    const response = await fetch('https://api.sea-lion.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${seaLionApiKey}`,
      },
      body: JSON.stringify({
        model: 'aisingapore/Qwen-SEA-LION-v4-32B-IT',
        messages: [
          {
            role: 'system',
            content:
              'You help AAC eldercare staff summarise senior conversations. Return only one valid JSON object. No markdown. No explanation.',
          },
          {
            role: 'user',
            content: `
${languageInstruction}

Senior transcript:
${transcript}

Return only this JSON object shape:
{
  "summary": "short AAC dashboard summary",
  "staff_narrative": "detailed paragraph describing the senior's complaints, emotions, concerns, and overall wellbeing for AAC staff",
  "key_complaints": ["complaint 1", "complaint 2"],
  "flags": ["flag 1"],
  "severity": "low",
  "suggested_services": ["service 1"],
  "reply_to_senior": "warm short reply to senior in their preferred language"
}
`,
          },
        ],
        temperature: 0.1,
      }),
    })

    const raw = await response.text()

    if (!response.ok) {
      throw new Error(`SEA-LION request failed: ${raw}`)
    }

    const seaLionData = JSON.parse(raw)
    const content = seaLionData?.choices?.[0]?.message?.content ?? '{}'
    const parsed = extractJsonObject(content)

    const result = {
      summary:
        typeof parsed.summary === 'string'
          ? parsed.summary
          : 'Senior completed a check-in.',

      staff_narrative:
        typeof parsed.staff_narrative === 'string'
          ? parsed.staff_narrative
          : 'Senior completed a check-in. Manual AAC review recommended.',

      key_complaints: Array.isArray(parsed.key_complaints)
        ? parsed.key_complaints
        : [],

      flags: Array.isArray(parsed.flags) ? parsed.flags : [],

      severity:
        typeof parsed.severity === 'string' ? parsed.severity : 'low',

      suggested_services: Array.isArray(parsed.suggested_services)
        ? parsed.suggested_services
        : ['Routine AAC monitoring'],

      reply_to_senior:
        typeof parsed.reply_to_senior === 'string'
          ? parsed.reply_to_senior
          : language === 'zh'
            ? '谢谢你分享。我会把你的情况转给乐龄中心工作人员。'
            : 'Thank you for sharing. I have sent your check-in to AAC staff.',
    }

    return new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify(fallbackResult(error.message)), {
      headers: { 'Content-Type': 'application/json' },
    })
  }
})