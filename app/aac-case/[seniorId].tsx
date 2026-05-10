import { Audio } from 'expo-av'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { supabase } from '../../src/lib/supabase'

import BackButton from '../../images/back-button.svg'

type Profile = {
  id: string
  full_name: string | null
  email: string | null
  phone: string | null
  profile_image_url: string | null
}

type Conversation = {
  id: string
  user_id: string | null
  senior_id: string | null
  transcript: string | null
  raw_transcript: string | null
  audio_url: string | null
  ai_summary: string | null
  staff_narrative: string | null
  key_complaints: string[] | null
  ai_flags: string[] | null
  suggested_services: string[] | null
  created_at: string
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleString('en-SG', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AacCaseDetailScreen() {
  const { seniorId } = useLocalSearchParams<{ seniorId: string }>()

  const [senior, setSenior] = useState<Profile | null>(null)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [remarks, setRemarks] = useState('')
  const [selectedServices, setSelectedServices] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [sound, setSound] = useState<Audio.Sound | null>(null)

  const [showFlags, setShowFlags] = useState(false)
  const [showComplaints, setShowComplaints] = useState(false)
  const [showHistory, setShowHistory] = useState(false)

  const allFlags = useMemo(() => {
    return conversations.flatMap((item) => item.ai_flags ?? [])
  }, [conversations])

  const totalFlags = allFlags.length

  const allComplaints = useMemo(() => {
    return Array.from(
      new Set(conversations.flatMap((item) => item.key_complaints ?? []))
    )
  }, [conversations])

  const suggestedServices = useMemo(() => {
    return Array.from(
      new Set(conversations.flatMap((item) => item.suggested_services ?? []))
    )
  }, [conversations])

  const latestConversation = conversations[0]

  async function loadCase() {
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, profile_image_url')
        .eq('id', seniorId)
        .maybeSingle()

      if (profileError) throw profileError

      setSenior(profile)

      const { data: conversationData, error: conversationError } =
        await supabase
          .from('voice_conversations')
          .select(
            `
            id,
            user_id,
            senior_id,
            transcript,
            raw_transcript,
            audio_url,
            ai_summary,
            staff_narrative,
            key_complaints,
            ai_flags,
            suggested_services,
            created_at
          `
          )
          .or(`user_id.eq.${seniorId},senior_id.eq.${seniorId}`)
          .order('created_at', { ascending: false })

      if (conversationError) throw conversationError

      setConversations(conversationData ?? [])
    } catch (error: any) {
      Alert.alert('Unable to load case', error.message ?? 'Try again.')
    } finally {
      setLoading(false)
    }
  }

  function toggleService(service: string) {
    setSelectedServices((prev) =>
      prev.includes(service)
        ? prev.filter((item) => item !== service)
        : [...prev, service]
    )
  }

  async function playAudio(item: Conversation) {
    try {
      if (!item.audio_url) {
        Alert.alert('No audio', 'This check-in does not have audio.')
        return
      }

      if (sound) {
        await sound.unloadAsync()
        setSound(null)
      }

      setPlayingId(item.id)

      const { sound: newSound } = await Audio.Sound.createAsync({
        uri: item.audio_url,
      })

      setSound(newSound)

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingId(null)
        }
      })

      await newSound.playAsync()
    } catch (error: any) {
      setPlayingId(null)
      Alert.alert('Audio failed', error.message ?? 'Unable to play audio.')
    }
  }

  async function submitReferral() {
    try {
      if (!seniorId) return

      setSubmitting(true)

      const { data: userData, error: userError } = await supabase.auth.getUser()

      if (userError) throw userError

      const { error } = await supabase.from('aic_referrals').insert({
        senior_id: seniorId,
        staff_id: userData.user?.id ?? null,
        conversation_id: latestConversation?.id ?? null,
        remarks,
        selected_services: selectedServices,
        status: 'submitted',
      })

      if (error) throw error

      router.replace('/sending-aic')
    } catch (error: any) {
      Alert.alert('Submit failed', error.message ?? 'Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    loadCase()

    return () => {
      if (sound) sound.unloadAsync()
    }
  }, [seniorId])

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#CFA57B" />
        <Text style={styles.loadingText}>loading case...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <BackButton width={43.2} height={43.2} />
      </Pressable>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          {senior?.profile_image_url ? (
            <Image
              source={{ uri: senior.profile_image_url }}
              style={styles.avatar}
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarText}>
                {(senior?.full_name ?? 'S').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          <Text style={styles.name}>{senior?.full_name ?? 'Unknown Senior'}</Text>
          <Text style={styles.meta}>{senior?.email ?? 'No email'}</Text>

          <View style={styles.flagBadge}>
            <Text style={styles.flagBadgeText}>{totalFlags} total flags</Text>
          </View>
        </View>

        <Pressable
          style={styles.dropdownHeader}
          onPress={() => setShowFlags((prev) => !prev)}
        >
          <Text style={styles.dropdownTitle}>flag details</Text>
          <Text style={styles.dropdownArrow}>{showFlags ? '▲' : '▼'}</Text>
        </Pressable>

        {showFlags && (
          <>
            {allFlags.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No flags detected.</Text>
              </View>
            ) : (
              allFlags.map((flag, index) => (
                <View key={`${flag}-${index}`} style={styles.flagItem}>
                  <Text style={styles.flagItemText}>⚠️ {flag}</Text>
                </View>
              ))
            )}
          </>
        )}

        <Text style={styles.sectionTitle}>AI summary</Text>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            {latestConversation?.ai_summary ?? 'No AI summary available.'}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>staff narrative</Text>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            {latestConversation?.staff_narrative ??
              'No staff narrative available.'}
          </Text>
        </View>

        <Pressable
          style={styles.dropdownHeader}
          onPress={() => setShowComplaints((prev) => !prev)}
        >
          <Text style={styles.dropdownTitle}>key complaints</Text>
          <Text style={styles.dropdownArrow}>
            {showComplaints ? '▲' : '▼'}
          </Text>
        </Pressable>

        {showComplaints && (
          <>
            {allComplaints.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No key complaints detected.</Text>
              </View>
            ) : (
              <View style={styles.chipWrap}>
                {allComplaints.map((complaint) => (
                  <View key={complaint} style={styles.warningChip}>
                    <Text style={styles.chipText}>{complaint}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        <Text style={styles.sectionTitle}>staff remarks</Text>

        <TextInput
          style={styles.input}
          value={remarks}
          onChangeText={setRemarks}
          placeholder="Type your remarks or thoughts..."
          placeholderTextColor="#777777"
          multiline
        />

        <Text style={styles.sectionTitle}>suggested services</Text>

        {suggestedServices.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No suggested services.</Text>
          </View>
        ) : (
          <View style={styles.chipWrap}>
            {suggestedServices.map((service) => {
              const selected = selectedServices.includes(service)

              return (
                <Pressable
                  key={service}
                  style={[
                    styles.serviceChip,
                    selected && styles.serviceChipSelected,
                  ]}
                  onPress={() => toggleService(service)}
                >
                  <Text
                    style={[
                      styles.serviceText,
                      selected && styles.serviceTextSelected,
                    ]}
                  >
                    {service}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        )}

        <Pressable
          style={styles.dropdownHeader}
          onPress={() => setShowHistory((prev) => !prev)}
        >
          <Text style={styles.dropdownTitle}>conversation history</Text>
          <Text style={styles.dropdownArrow}>{showHistory ? '▲' : '▼'}</Text>
        </Pressable>

        {showHistory && (
          <>
            {conversations.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  No conversation history available.
                </Text>
              </View>
            ) : (
              conversations.map((item) => (
                <View key={item.id} style={styles.historyCard}>
                  <Text style={styles.historyDate}>
                    {formatDate(item.created_at)}
                  </Text>

                  <Text style={styles.historySummary}>
                    {item.ai_summary ?? 'No summary.'}
                  </Text>

                  {item.staff_narrative ? (
                    <Text style={styles.historyNarrative}>
                      {item.staff_narrative}
                    </Text>
                  ) : null}

                  <Text style={styles.transcript}>{item.transcript}</Text>

                  <Pressable
                    style={styles.audioButton}
                    onPress={() => playAudio(item)}
                  >
                    <Text style={styles.audioButtonText}>
                      {playingId === item.id ? 'playing...' : 'play audio'}
                    </Text>
                  </Pressable>
                </View>
              ))
            )}
          </>
        )}

        <Pressable
          style={[styles.submitButton, submitting && styles.disabledButton]}
          onPress={submitReferral}
          disabled={submitting}
        >
          <Text style={styles.submitText}>
            {submitting ? 'submitting...' : 'submit referral'}
          </Text>
        </Pressable>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },

  center: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: '900',
    color: '#000000',
  },

  backButton: {
    position: 'absolute',
    left: 26.8,
    top: 65,
    width: 43.2,
    height: 43.2,
    zIndex: 20,
  },

  scroll: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 26,
    paddingTop: 128,
    paddingBottom: 40,
  },

  profileCard: {
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    borderRadius: 32,
    padding: 24,
    alignItems: 'center',
  },

  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },

  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#CFA57B',
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarText: {
    fontSize: 38,
    fontWeight: '900',
    color: '#000000',
  },

  name: {
    marginTop: 14,
    fontSize: 30,
    fontWeight: '900',
    color: '#000000',
    textAlign: 'center',
  },

  meta: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: '800',
    color: '#444444',
    textAlign: 'center',
  },

  flagBadge: {
    marginTop: 16,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },

  flagBadgeText: {
    color: '#991B1B',
    fontWeight: '900',
    fontSize: 15,
  },

  sectionTitle: {
    marginTop: 28,
    marginBottom: 12,
    fontSize: 26,
    fontWeight: '900',
    color: '#000000',
    textTransform: 'lowercase',
  },

  dropdownHeader: {
    marginTop: 28,
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  dropdownTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#000000',
    textTransform: 'lowercase',
  },

  dropdownArrow: {
    fontSize: 20,
    fontWeight: '900',
    color: '#000000',
  },

  emptyBox: {
    backgroundColor: '#E5E7EB',
    padding: 18,
    borderRadius: 22,
    marginTop: 12,
  },

  emptyText: {
    color: '#444444',
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 23,
  },

  flagItem: {
    backgroundColor: '#FFF7ED',
    borderWidth: 3,
    borderColor: '#FDBA74',
    padding: 16,
    borderRadius: 22,
    marginTop: 12,
  },

  flagItemText: {
    color: '#9A3412',
    fontWeight: '900',
    fontSize: 16,
    lineHeight: 23,
  },

  infoBox: {
    backgroundColor: '#E5E7EB',
    padding: 20,
    borderRadius: 24,
  },

  infoText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '800',
    color: '#000000',
  },

  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },

  warningChip: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
  },

  chipText: {
    color: '#991B1B',
    fontWeight: '900',
    fontSize: 14,
  },

  input: {
    minHeight: 120,
    backgroundColor: '#E5E7EB',
    borderRadius: 24,
    padding: 18,
    textAlignVertical: 'top',
    fontSize: 16,
    fontWeight: '800',
    color: '#000000',
  },

  serviceChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#CFA57B',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
  },

  serviceChipSelected: {
    backgroundColor: '#FCF4E9',
  },

  serviceText: {
    color: '#000000',
    fontWeight: '900',
    fontSize: 14,
  },

  serviceTextSelected: {
    color: '#000000',
  },

  historyCard: {
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    borderRadius: 26,
    padding: 18,
    marginTop: 12,
  },

  historyDate: {
    fontSize: 13,
    fontWeight: '900',
    color: '#6B7280',
  },

  historySummary: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: '900',
    color: '#000000',
    lineHeight: 23,
  },

  historyNarrative: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: '800',
    color: '#333333',
    lineHeight: 22,
  },

  transcript: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: '700',
    color: '#444444',
    lineHeight: 22,
  },

  audioButton: {
    marginTop: 14,
    backgroundColor: '#000000',
    paddingVertical: 14,
    borderRadius: 999,
  },

  audioButtonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '900',
  },

  submitButton: {
    marginTop: 26,
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    paddingVertical: 18,
    borderRadius: 999,
  },

  disabledButton: {
    opacity: 0.55,
  },

  submitText: {
    color: '#000000',
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '900',
  },
})