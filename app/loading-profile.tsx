import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'

import BackButton from '../images/back-button.svg'
import HoldOnLogoDescription from '../images/hold-on-logo-descriptionn.svg'
import ProfileCompleted from '../images/profile-completed.svg'

export default function LoadingProfileScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>()

  const dot1 = useRef(new Animated.Value(0)).current
  const dot2 = useRef(new Animated.Value(0)).current
  const dot3 = useRef(new Animated.Value(0)).current

  const loadingTranslateY = useRef(new Animated.Value(0)).current
  const completedTranslateY = useRef(new Animated.Value(874)).current

  function animateDot(dot: Animated.Value, delay: number) {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(dot, {
          toValue: -14,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(dot, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
      ])
    ).start()
  }

  useEffect(() => {
    animateDot(dot1, 0)
    animateDot(dot2, 140)
    animateDot(dot3, 280)

    const timer = setTimeout(() => {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(loadingTranslateY, {
            toValue: -874,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(completedTranslateY, {
            toValue: 0,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(1200),
      ]).start(() => {
        router.replace((next as any) || '/senior-home')
      })
    }, 3000)

    return () => clearTimeout(timer)
  }, [])

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.loadingScreen,
          { transform: [{ translateY: loadingTranslateY }] },
        ]}
      >
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <BackButton width={43.2} height={43.2} />
        </Pressable>

        <View style={styles.holdOnWrapper}>
          <HoldOnLogoDescription width={311} height={339} />
        </View>

        <View style={styles.dotsWrapper}>
          <Animated.View style={[styles.dot, { transform: [{ translateY: dot1 }] }]} />
          <Animated.View style={[styles.dot, { transform: [{ translateY: dot2 }] }]} />
          <Animated.View style={[styles.dot, { transform: [{ translateY: dot3 }] }]} />
        </View>
      </Animated.View>

      <Animated.View
        style={[
          styles.completedScreen,
          { transform: [{ translateY: completedTranslateY }] },
        ]}
      >
        <View style={styles.profileCompletedWrapper}>
          <ProfileCompleted width={291} height={375} />
        </View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },

  loadingScreen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
  },

  completedScreen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
  },

  backButton: {
    position: 'absolute',
    left: 26.8,
    top: 65,
    width: 43.2,
    height: 43.2,
  },

  holdOnWrapper: {
    position: 'absolute',
    left: 46,
    top: 139,
    width: 311,
    height: 339,
  },

  dotsWrapper: {
    position: 'absolute',
    top: 615,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
  },

  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#000000',
  },

  profileCompletedWrapper: {
    position: 'absolute',
    left: 72,
    top: 239,
    width: 291,
    height: 375,
  },
})