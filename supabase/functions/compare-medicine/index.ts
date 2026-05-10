import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

serve(async (req) => {
  try {
    const { registeredText, verificationText } = await req.json()

    const seaLionApiKey = Deno.env.get('SEALION_API_KEY')

    if (!seaLionApiKey) {
      throw new Error('Missing SEALION_API_KEY')
    }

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
            content: 'You compare medicine label text. Return JSON only.',
          },
          {
            role: 'user',
            content: `
Registered medicine text:
${registeredText}

Today medicine text:
${verificationText}

Decide if these likely refer to the same medicine/product.

Return ONLY JSON:
{
  "match": true,
  "confidence": 0.95,
  "reason": "The medicine names are similar."
}
`,
          },
        ],
        temperature: 0,
      }),
    })

    const raw = await response.text()
    const data = JSON.parse(raw)

    let content = data?.choices?.[0]?.message?.content ?? '{}'

    content = content
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim()

    const parsed = JSON.parse(content)

    return new Response(JSON.stringify(parsed), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(
      JSON.stringify({
        match: false,
        confidence: 0,
        reason: error.message,
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
})