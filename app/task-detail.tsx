import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { supabase } from '../src/lib/supabase'

import BackButton from '../images/back-button.svg'
import PointIcon from '../images/point-icon.svg'

export default function TaskDetailScreen() {
  const { title, description, points } = useLocalSearchParams<{
    title: string
    description: string
    points: string
  }>()

  const [completed, setCompleted] = useState(false)
  const [loading, setLoading] = useState(false)

  async function addPointsToProfile(userId: string, earnedPoints: number) {
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('points')
      .eq('id', userId)
      .single()

    if (fetchError) throw fetchError

    const currentPoints = profile?.points ?? 0

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        points: currentPoints + earnedPoints,
      })
      .eq('id', userId)

    if (updateError) throw updateError
  }

  async function completeTask() {
    if (completed || loading) return

    try {
      setLoading(true)

      const earnedPoints = Number(points ?? 0)

      const { data: userData } = await supabase.auth.getUser()

      if (!userData.user) {
        throw new Error('User not logged in.')
      }

      await supabase.from('points_ledger').insert({
        points: earnedPoints,
        reason: 'task_completed',
      })

      await addPointsToProfile(userData.user.id, earnedPoints)

      setCompleted(true)

      Alert.alert(
        'Great job!',
        `You earned ${earnedPoints} points.`,
        [
          {
            text: 'Back Home',
            onPress: () => router.replace('/senior-home'),
          },
        ]
      )
    } catch (error: any) {
      Alert.alert('Error', error.message ?? 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <BackButton width={43.2} height={43.2} />
      </Pressable>

      <View style={styles.content}>
        <Text style={styles.kicker}>today’s task</Text>

        <Text style={styles.title}>
          {title}
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>

        <View style={styles.rewardCard}>
          <PointIcon width={72} height={54} />

          <View style={styles.rewardTextWrapper}>
            <Text style={styles.rewardLabel}>reward</Text>
            <Text style={styles.rewardValue}>+{points} points</Text>
          </View>
        </View>

        <View style={styles.noteCard}>
          <Text style={styles.noteTitle}>how it works</Text>
          <Text style={styles.noteText}>
            Complete this task and your points will be added to your HoYeh balance.
          </Text>
        </View>
      </View>

      <Pressable
        style={[
          styles.submitButton,
          completed && styles.completedButton,
          loading && styles.disabledButton,
        ]}
        onPress={completeTask}
        disabled={completed || loading}
      >
        <Text style={styles.submitButtonText}>
          {completed
            ? 'completed'
            : loading
              ? 'adding points...'
              : 'complete task'}
        </Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },

  backButton: {
    position: 'absolute',
    left: 26.8,
    top: 65,
    width: 43.2,
    height: 43.2,
    zIndex: 10,
  },

  content: {
    position: 'absolute',
    left: 40,
    right: 40,
    top: 155,
  },

  kicker: {
    fontSize: 22,
    fontWeight: '900',
    color: '#CFA57B',
    marginBottom: 8,
    textTransform: 'lowercase',
  },

  title: {
    fontSize: 38,
    fontWeight: '900',
    color: '#000000',
    lineHeight: 44,
    marginBottom: 12,
  },

  description: {
    fontSize: 22,
    color: '#000000',
    lineHeight: 30,
    marginBottom: 32,
  },

  rewardCard: {
    width: 323,
    minHeight: 118,
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  rewardTextWrapper: {
    marginLeft: 18,
  },

  rewardLabel: {
    fontSize: 18,
    fontWeight: '900',
    color: '#000000',
    marginBottom: 2,
  },

  rewardValue: {
    fontSize: 27,
    fontWeight: '900',
    color: '#000000',
  },

  noteCard: {
    width: 323,
    backgroundColor: '#E5E7EB',
    borderRadius: 22,
    paddingHorizontal: 22,
    paddingVertical: 20,
  },

  noteTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#000000',
    marginBottom: 8,
  },

  noteText: {
    fontSize: 17,
    color: '#444444',
    lineHeight: 24,
  },

  submitButton: {
    position: 'absolute',
    left: 40,
    top: 720,
    width: 323,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FCF4E9',
    borderWidth: 4,
    borderColor: '#CFA57B',
    justifyContent: 'center',
    alignItems: 'center',
  },

  completedButton: {
    opacity: 0.55,
  },

  disabledButton: {
    opacity: 0.5,
  },

  submitButtonText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#000000',
  },
})