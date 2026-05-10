import { supabase } from './supabase'

export async function cleanTranscript({
  transcript,
  preferredLanguage,
}: {
  transcript: string
  preferredLanguage: string
}) {
  const { data, error } = await supabase.functions.invoke(
    'clean-transcript',
    {
      body: {
        transcript,
        preferredLanguage,
      },
    }
  )

  if (error) {
    throw error
  }

  return data.cleanedTranscript as string
}