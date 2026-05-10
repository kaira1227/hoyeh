import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

serve(async (req) => {
  try {
    const { transcript, preferredLanguage } = await req.json()

    const seaLionApiKey = Deno.env.get('SEALION_API_KEY')

    if (!seaLionApiKey) {
      throw new Error('Missing SEALION_API_KEY')
    }

    const language =
      preferredLanguage?.trim()?.toLowerCase() === 'zh' ? 'zh' : 'en'

    if (language !== 'en') {
      return new Response(
        JSON.stringify({
          cleanedTranscript: transcript,
        }),
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
    }

    const response = await fetch(
      'https://api.sea-lion.ai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seaLionApiKey}`,
        },
        body: JSON.stringify({
          model: 'aisingapore/Qwen-SEA-LION-v4-32B-IT',
          temperature: 0.1,
          messages: [
            {
              role: 'system',
              content:
                'You are a Singapore Singlish transcript correction assistant.',
            },
            {
              role: 'user',
              content: `
Correct this Singaporean eldercare transcript.

Rules:
- Keep Singlish naturally.
- Preserve lah, leh, lor, meh, sia.
- Preserve Singlish words like:
  shag, sian, jialat, chialat, kaypoh, kiasu, kiasi,
  shiok, paiseh, alamak, aiyoh, aiya, wah,
  makan, tapao, dabao, chope, bo bian, suay,
  blur sotong, catch no ball, steady pom pi pi.

- Fix obvious Whisper mistakes.
- Do NOT translate into another language.
- Do NOT over-correct grammar.
- Keep elderly Singapore speaking style natural.
- Return ONLY the corrected transcript text.

Transcript:
${transcript}
`,
            },
          ],
        }),
      }
    )

    const raw = await response.text()

    if (!response.ok) {
      throw new Error(raw)
    }

    const data = JSON.parse(raw)

    const cleanedTranscript =
      data?.choices?.[0]?.message?.content?.trim() || transcript

    return new Response(
      JSON.stringify({
        cleanedTranscript,
      }),
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({
        cleanedTranscript: '',
        error: error.message,
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
  }
})