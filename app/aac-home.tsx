import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import {
  calculateRisk,
  getRiskLabel,
  RiskLevel,
} from '../src/lib/riskEngine'
import { supabase } from '../src/lib/supabase'

type VoiceConversation = {
  id: string
  user_id: string | null
  senior_id: string | null
  transcript: string | null
  ai_summary: string | null
  ai_flags: string[] | null
  suggested_services: string[] | null
  created_at: string
}

type Profile = {
  id: string
  full_name: string | null
  email: string | null
  profile_image_url: string | null
}

type SeniorCard = {
  senior: Profile
  totalFlags: number
  latestSummary: string
  latestDate: string
  conversations: VoiceConversation[]
  risk: RiskLevel
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleString('en-SG', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function riskBadgeStyle(risk: RiskLevel) {
  if (risk === 'high') return styles.highRisk
  if (risk === 'medium') return styles.mediumRisk
  return styles.lowRisk
}

export default function AacHomeScreen() {
  const [seniors, setSeniors] = useState<SeniorCard[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  async function loadDashboard() {
    try {
      const { data: conversations, error: conversationsError } = await supabase
        .from('voice_conversations')
        .select(
          'id, user_id, senior_id, transcript, ai_summary, ai_flags, suggested_services, created_at'
        )
        .order('created_at', { ascending: false })

      if (conversationsError) throw conversationsError

      const seniorIds = Array.from(
        new Set(
          (conversations ?? [])
            .map((item) => item.senior_id ?? item.user_id)
            .filter(Boolean)
        )
      ) as string[]

      let profilesById: Record<string, Profile> = {}

      if (seniorIds.length > 0) {
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, email, profile_image_url')
          .in('id', seniorIds)

        if (profilesError) throw profilesError

        profilesById = Object.fromEntries(
          (profiles ?? []).map((profile) => [profile.id, profile])
        )
      }

      const grouped: Record<string, VoiceConversation[]> = {}

      for (const conversation of conversations ?? []) {
        const seniorId = conversation.senior_id ?? conversation.user_id
        if (!seniorId) continue

        if (!grouped[seniorId]) grouped[seniorId] = []
        grouped[seniorId].push(conversation)
      }

      const seniorCards: SeniorCard[] = Object.entries(grouped)
        .map(([seniorId, items]) => {
          const profile = profilesById[seniorId]

          const totalFlags = items.reduce(
            (sum, item) => sum + (item.ai_flags?.length ?? 0),
            0
          )

          const combinedText = items
            .map((item) =>
              [
                item.transcript,
                item.ai_summary,
                ...(item.ai_flags ?? []),
                ...(item.suggested_services ?? []),
              ].join(' ')
            )
            .join(' ')

          const risk = calculateRisk({
            totalFlags,
            text: combinedText,
          })

          return {
            senior: profile ?? {
              id: seniorId,
              full_name: 'Unknown Senior',
              email: null,
              profile_image_url: null,
            },
            conversations: items,
            totalFlags,
            latestSummary:
              items[0]?.ai_summary ??
              items[0]?.transcript ??
              'No summary available.',
            latestDate: items[0]?.created_at,
            risk,
          }
        })
        .sort((a, b) => {
          const order = { high: 3, medium: 2, low: 1 }
          return order[b.risk] - order[a.risk] || b.totalFlags - a.totalFlags
        })

      setSeniors(seniorCards)
    } catch (error: any) {
      console.log('AAC dashboard error:', error)
      Alert.alert('Unable to load dashboard', error.message ?? 'Try again.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  async function refresh() {
    setRefreshing(true)
    await loadDashboard()
  }

  useEffect(() => {
  loadDashboard()

  const channel = supabase
    .channel(`aac-dashboard-realtime-${Date.now()}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'voice_conversations',
      },
      () => {
        loadDashboard()
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [])

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#CFA57B" />
        <Text style={styles.loadingText}>loading AAC dashboard...</Text>
      </View>
    )
  }

  const reviewCount = seniors.filter((item) => item.risk === 'medium').length
  const urgentCount = seniors.filter((item) => item.risk === 'high').length

  return (
    <View style={styles.container}>
      <Text style={styles.title}>AAC dashboard</Text>
      <Text style={styles.subtitle}>senior check-ins overview</Text>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{seniors.length}</Text>
          <Text style={styles.statLabel}>seniors</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{reviewCount}</Text>
          <Text style={styles.statLabel}>review</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{urgentCount}</Text>
          <Text style={styles.statLabel}>urgent</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>today’s cases</Text>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        {seniors.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>no seniors yet</Text>
            <Text style={styles.emptyText}>
              Senior check-ins will appear here once they complete a voice check-in.
            </Text>
          </View>
        ) : (
          seniors.map((item) => (
            <Pressable
              key={item.senior.id}
              style={styles.card}
              onPress={() => router.push(`/aac-case/${item.senior.id}`)}
            >
              <View style={styles.avatarWrap}>
                {item.senior.profile_image_url ? (
                  <Image
                    source={{ uri: item.senior.profile_image_url }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarText}>
                      {(item.senior.full_name ?? 'S').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}

                {item.totalFlags >= 3 && <View style={styles.redAlertDot} />}
              </View>

              <View style={styles.cardBody}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.name}>
                    {item.senior.full_name ?? 'Unknown Senior'}
                  </Text>

                  <View style={[styles.riskBadge, riskBadgeStyle(item.risk)]}>
                    <Text style={styles.riskText}>
                      {getRiskLabel(item.risk)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.flagText}>
                  {item.totalFlags} total flags
                </Text>

                <Text style={styles.summary} numberOfLines={2}>
                  {item.latestSummary}
                </Text>

                <Text style={styles.date}>
                  {formatDate(item.latestDate)}
                </Text>
              </View>
            </Pressable>
          ))
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 26,
    paddingTop: 72,
  },

  loadingContainer: {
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

  title: {
    fontSize: 38,
    fontWeight: '900',
    color: '#000000',
    lineHeight: 44,
  },

  subtitle: {
    marginTop: 6,
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
  },

  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 26,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
  },

  statNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: '#000000',
  },

  statLabel: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: '900',
    color: '#000000',
  },

  sectionHeader: {
    marginTop: 28,
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 27,
    fontWeight: '900',
    color: '#000000',
  },

  list: {
    flex: 1,
    marginTop: 18,
  },

  listContent: {
    paddingBottom: 30,
  },

  emptyCard: {
    backgroundColor: '#E5E7EB',
    borderRadius: 24,
    padding: 24,
  },

  emptyTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#000000',
  },

  emptyText: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: '700',
    color: '#444444',
    lineHeight: 25,
  },

  card: {
    flexDirection: 'row',
    backgroundColor: '#E5E7EB',
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },

  avatarWrap: {
    position: 'relative',
    marginRight: 14,
  },

  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },

  avatarFallback: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#000000',
  },

  redAlertDot: {
    position: 'absolute',
    right: -2,
    top: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },

  cardBody: {
    flex: 1,
  },

  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    alignItems: 'center',
  },

  name: {
    flex: 1,
    fontSize: 20,
    fontWeight: '900',
    color: '#000000',
  },

  riskBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  lowRisk: {
    backgroundColor: '#DCFCE7',
  },

  mediumRisk: {
    backgroundColor: '#FEF3C7',
  },

  highRisk: {
    backgroundColor: '#FEE2E2',
  },

  riskText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#000000',
  },

  flagText: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '900',
    color: '#EF4444',
  },

  summary: {
    marginTop: 6,
    fontSize: 15,
    fontWeight: '700',
    color: '#444444',
    lineHeight: 21,
  },

  date: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '800',
    color: '#6B7280',
  },
})