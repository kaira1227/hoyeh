import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native'

import { supabase } from '../src/lib/supabase'

type Reward = {
  id: string
  title: string
  description: string
  pointsRequired: number
}

const rewards: Reward[] = [
  {
    id: 'ntuc-5',
    title: '$5 NTUC Voucher',
    description: 'Redeem for groceries and daily essentials.',
    pointsRequired: 500,
  },
  {
    id: 'ntuc-10',
    title: '$10 NTUC Voucher',
    description: 'A bigger reward for staying active and healthy.',
    pointsRequired: 950,
  },
  {
    id: 'coffee',
    title: 'Free Kopi Treat',
    description: 'Enjoy a small drink reward.',
    pointsRequired: 250,
  },
]

export default function PointsRedemptionScreen() {
  const [points, setPoints] = useState(0)

  useEffect(() => {
    loadPoints()
  }, [])

  async function loadPoints() {
    try {
      const { data: userData } = await supabase.auth.getUser()

      if (!userData.user) return

      const { data, error } = await supabase
        .from('profiles')
        .select('points')
        .eq('id', userData.user.id)
        .single()

      if (error) throw error

      setPoints(data?.points ?? 0)
    } catch (error) {
      console.log(error)
    }
  }

  async function redeemReward(reward: Reward) {
    if (points < reward.pointsRequired) {
      Alert.alert(
        'Not enough points',
        `You need ${reward.pointsRequired - points} more points to redeem this.`
      )
      return
    }

    try {
      const { data: userData } = await supabase.auth.getUser()

      if (!userData.user) return

      const newPoints = points - reward.pointsRequired

      const { error } = await supabase
        .from('profiles')
        .update({ points: newPoints })
        .eq('id', userData.user.id)

      if (error) throw error

      setPoints(newPoints)

      Alert.alert(
        'Redeemed successfully!',
        `You have redeemed ${reward.title}. AAC staff or your caregiver will help you receive it.`
      )
    } catch (error) {
      console.log(error)
      Alert.alert('Error', 'Unable to redeem reward now. Please try again.')
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <Text style={styles.headerTitle}>Rewards</Text>
      </View>

      <View style={styles.pointsCard}>
        <Text style={styles.pointsLabel}>Your Points</Text>
        <Text style={styles.pointsValue}>{points}</Text>
        <Text style={styles.pointsHint}>
          Keep completing daily tasks to earn more rewards.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Redeem Rewards</Text>

      <ScrollView
        contentContainerStyle={styles.rewardsContent}
        showsVerticalScrollIndicator={false}
      >
        {rewards.map((reward) => {
          const canRedeem = points >= reward.pointsRequired

          return (
            <View key={reward.id} style={styles.rewardCard}>
              <View style={styles.rewardIcon}>
                <Text style={styles.rewardEmoji}>🎁</Text>
              </View>

              <View style={styles.rewardInfo}>
                <Text style={styles.rewardTitle}>{reward.title}</Text>
                <Text style={styles.rewardDescription}>
                  {reward.description}
                </Text>

                <Text style={styles.rewardPoints}>
                  {reward.pointsRequired} points
                </Text>

                <Pressable
                  style={[
                    styles.redeemButton,
                    !canRedeem && styles.redeemButtonDisabled,
                  ]}
                  onPress={() => redeemReward(reward)}
                >
                  <Text style={styles.redeemButtonText}>
                    {canRedeem ? 'Redeem' : 'Not enough points'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )
        })}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8E7',
    paddingHorizontal: 22,
    paddingTop: 58,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  backButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },

  backText: {
    fontSize: 42,
    fontWeight: '800',
    color: '#111827',
    marginTop: -4,
  },

  headerTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#111827',
  },

  pointsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 24,
    marginBottom: 28,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },

  pointsLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#6B7280',
  },

  pointsValue: {
    fontSize: 54,
    fontWeight: '900',
    color: '#111827',
    marginTop: 4,
  },

  pointsHint: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 22,
    marginTop: 6,
  },

  sectionTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 16,
  },

  rewardsContent: {
    paddingBottom: 40,
  },

  rewardCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 18,
    marginBottom: 18,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },

  rewardIcon: {
    width: 70,
    height: 70,
    borderRadius: 24,
    backgroundColor: '#FFE8A3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },

  rewardEmoji: {
    fontSize: 34,
  },

  rewardInfo: {
    flex: 1,
  },

  rewardTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 4,
  },

  rewardDescription: {
    fontSize: 15,
    color: '#6B7280',
    lineHeight: 21,
    marginBottom: 10,
  },

  rewardPoints: {
    fontSize: 17,
    fontWeight: '800',
    color: '#F59E0B',
    marginBottom: 12,
  },

  redeemButton: {
    backgroundColor: '#F59E0B',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
  },

  redeemButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },

  redeemButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
})