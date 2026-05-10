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

import Mascot from '../images/mascot.svg'
import MicButton from '../images/mic-button.svg'
import OverlayAboveMascot from '../images/overlay-above-the-mascot.svg'
import PointIcon from '../images/point-icon.svg'
import TodayTasksBackground from '../images/today-tasks-title-background.svg'

type Task = {
  title: string
  description: string
  points: number
  type: 'normal' | 'medicine'
  registrationId?: string
  timeOfDay?: string
  imageUrl?: string
}

export default function SeniorHomeScreen() {
  const [points, setPoints] = useState(0)
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    loadHomeData()
  }, [])

  async function loadHomeData() {
    await loadPoints()
    await loadTasks()
  }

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

  async function loadTasks() {
    const baseTasks: Task[] = [
      {
        title: 'Daily Walking Goal',
        description: 'Complete 5,000 steps today',
        points: 20,
        type: 'normal',
      },
      {
        title: 'Drink More Water',
        description: 'Drink at least 6 cups of water',
        points: 15,
        type: 'normal',
      },
    ]

    try {
      const { data: userData } = await supabase.auth.getUser()

      if (!userData.user) {
        setTasks(baseTasks)
        return
      }

      const { data: medicineData, error } = await supabase
        .from('medicine_registrations')
        .select('id, time_of_day, image_url')
        .eq('uploaded_by', userData.user.id)
        .order('created_at', { ascending: false })
        .limit(1)

      if (error) throw error

      if (medicineData && medicineData.length > 0) {
        const medicine = medicineData[0]

        baseTasks.push({
          title: 'Medication Check',
          description: 'Verify your medicine intake',
          points: 30,
          type: 'medicine',
          registrationId: medicine.id,
          timeOfDay: medicine.time_of_day,
          imageUrl: medicine.image_url,
        })
      } else {
        baseTasks.push({
          title: 'Medication Check',
          description: 'Set up your medicine first',
          points: 30,
          type: 'medicine',
        })
      }

      setTasks(baseTasks)
    } catch (error) {
      console.log(error)
      setTasks(baseTasks)
    }
  }

  function openTask(task: Task) {
    if (task.type === 'medicine') {
      if (!task.registrationId || !task.timeOfDay || !task.imageUrl) {
        Alert.alert(
          'Medicine setup needed',
          'Please register your medicine first.',
          [
            {
              text: 'Go to setup',
              onPress: () => router.push('/medicine-setup'),
            },
            {
              text: 'Cancel',
              style: 'cancel',
            },
          ]
        )
        return
      }

      router.push({
        pathname: '/medicine-verify',
        params: {
          registrationId: task.registrationId,
          timeOfDay: task.timeOfDay,
          imageUrl: task.imageUrl,
        },
      })

      return
    }

    router.push({
      pathname: '/task-detail',
      params: {
        title: task.title,
        description: task.description,
        points: String(task.points),
      },
    })
  }

  return (
    <View style={styles.container}>
      <Pressable
        style={styles.pointsContainer}
        onPress={() => router.push('/points-redemption')}
      >
        <PointIcon width={63} height={46.8} />

        <Text style={styles.pointsText}>
          {points}
        </Text>
      </Pressable>

      <Pressable
        style={styles.mascotContainer}
        onPress={() => router.push('/account')}
      >
        <Mascot width={680} height={720} />
      </Pressable>

      <View style={styles.overlayContainer}>
        <OverlayAboveMascot width={452} height={577} />
      </View>

      <View style={styles.todayTaskHeader}>
        <TodayTasksBackground width={402} height={66} />
      </View>

      <ScrollView
        style={styles.tasksScroll}
        contentContainerStyle={styles.tasksContent}
        showsVerticalScrollIndicator={false}
      >
        {tasks.map((task, index) => (
          <Pressable
            key={`${task.title}-${index}`}
            style={styles.taskCard}
            onPress={() => openTask(task)}
          >
            <Text style={styles.taskTitle}>
              {task.title}
            </Text>

            <Text style={styles.taskDescription}>
              {task.description}
            </Text>
          </Pressable>
        ))}

        <View style={{ height: 240 }} />
      </ScrollView>

      <Pressable
        style={styles.micButton}
        onPress={() => router.push('/voice-checkin')}
      >
        <MicButton width={190} height={190} />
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

  pointsContainer: {
    position: 'absolute',
    left: 14,
    top: 66,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 20,
  },

  pointsText: {
    fontSize: 30,
    fontWeight: '900',
    color: '#000000',
    marginLeft: 8,
  },

  mascotContainer: {
    position: 'absolute',
    left: -145,
    top: 90,
    width: 680,
    height: 720,
    zIndex: 1,
  },

  overlayContainer: {
    position: 'absolute',
    left: -10,
    top: 410,
    width: 452,
    height: 577,
    zIndex: 2,
  },

  todayTaskHeader: {
    position: 'absolute',
    left: 0,
    top: 420,
    width: 402,
    height: 66,
    zIndex: 4,
  },

  tasksScroll: {
    position: 'absolute',
    top: 500,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 5,
  },

  tasksContent: {
    alignItems: 'center',
    paddingBottom: 260,
  },

  taskCard: {
    width: 340,
    backgroundColor: '#E5E7EB',
    borderRadius: 22,
    paddingVertical: 18,
    paddingHorizontal: 22,
    marginBottom: 16,
  },

  taskTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#000000',
    marginBottom: 6,
  },

  taskDescription: {
    fontSize: 16,
    color: '#444444',
    lineHeight: 22,
  },

  micButton: {
    position: 'absolute',
    left: 123,
    top: 684,
    width: 190,
    height: 190,
    zIndex: 10,
  },
})