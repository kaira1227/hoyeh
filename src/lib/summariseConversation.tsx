import { supabase } from './supabase'

export async function summariseConversation({
  transcript,
  preferredLanguage,
}: {
  transcript: string
  preferredLanguage: string
}) {
  const { data, error } = await supabase.functions.invoke(
    'summarise-conversation',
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

  return data as {
    summary: string
    staff_narrative: string
    key_complaints: string[]
    flags: string[]
    severity: string
    suggested_services: string[]
    reply_to_senior: string
  }
}