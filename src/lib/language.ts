export type SupportedLanguage = 'en' | 'zh' | 'ms' | 'ta'

export function normalizePreferredLanguage(
  lang?: string | null
): SupportedLanguage {
  const cleaned = (lang ?? 'en').trim().toLowerCase()

  if (cleaned === 'english') return 'en'
  if (cleaned === 'chinese') return 'zh'
  if (cleaned === 'mandarin') return 'zh'
  if (cleaned === 'malay') return 'ms'
  if (cleaned === 'tamil') return 'ta'

  if (cleaned === 'en') return 'en'
  if (cleaned === 'zh') return 'zh'
  if (cleaned === 'ms') return 'ms'
  if (cleaned === 'ta') return 'ta'

  return 'en'
}

export function getWhisperPrompt(language: SupportedLanguage) {
  if (language === 'en') {
    return [
      'The speaker is a Singaporean senior speaking English or Singlish.',
      'Transcribe into English only.',
      'Do not translate into Chinese, Malay, Tamil, or any other language.',
      'Keep Singlish words as spoken.',
      'Common Singlish words include lah, leh, lor, meh, sia, sian, shag, jialat, chialat, kaypoh, kiasu, kiasi, shiok, paiseh, alamak, aiyoh, aiya, wah, makan, tapao, dabao, chope, can, cannot.',
      'If unsure, prefer Singapore English spelling.',
    ].join(' ')
  }

  if (language === 'zh') {
    return [
      'The speaker is a Singaporean senior speaking Mandarin Chinese.',
      'Transcribe in Chinese.',
      'Do not translate into English unless the speaker uses English words.',
    ].join(' ')
  }

  if (language === 'ms') {
    return [
      'The speaker is a Singaporean senior speaking Malay.',
      'Transcribe in Malay.',
      'Do not translate.',
    ].join(' ')
  }

  return [
    'The speaker is a Singaporean senior speaking Tamil.',
    'Transcribe in Tamil.',
    'Do not translate.',
  ].join(' ')
}