import {
    getWhisperPrompt,
    normalizePreferredLanguage,
} from './language'
import { fixEnglishSinglishTranscript } from './transcriptCorrections/singlish'

const CLOUDFLARE_TRANSCRIBE_URL =
  'https://hoyeh-transcribe.andynilessim05.workers.dev'

export { normalizePreferredLanguage }

export async function transcribeAudio({
  audioUri,
  preferredLanguage,
}: {
  audioUri: string
  preferredLanguage: string | null | undefined
}) {
  const language = normalizePreferredLanguage(preferredLanguage)
  const prompt = getWhisperPrompt(language)

  const formData = new FormData()

  formData.append('audio', {
    uri: audioUri,
    name: 'voice.m4a',
    type: 'audio/m4a',
  } as any)

  formData.append('preferredLanguage', language)
  formData.append('language', language)
  formData.append('prompt', prompt)

  const response = await fetch(CLOUDFLARE_TRANSCRIBE_URL, {
    method: 'POST',
    body: formData,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error ?? 'Transcription failed')
  }

  const rawText = String(data.text ?? '').trim()

  if (language === 'en') {
    return fixEnglishSinglishTranscript(rawText)
  }

  return rawText
}