import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import {
    Animated,
    Easing,
    StyleSheet,
    Text,
    View,
} from 'react-native'

import SendingDescriptionAic from '../images/sending-description-aic.svg'

export default function SendingAicScreen() {
  const [completed, setCompleted] = useState(false)

  const dot1 = useRef(new Animated.Value(0.3)).current
  const dot2 = useRef(new Animated.Value(0.3)).current
  const dot3 = useRef(new Animated.Value(0.3)).current

  const tickScale = useRef(new Animated.Value(0)).current
  const tickOpacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const dotAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(dot1, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),

        Animated.timing(dot2, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),

        Animated.timing(dot3, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),

        Animated.parallel([
          Animated.timing(dot1, {
            toValue: 0.3,
            duration: 260,
            useNativeDriver: true,
          }),

          Animated.timing(dot2, {
            toValue: 0.3,
            duration: 260,
            useNativeDriver: true,
          }),

          Animated.timing(dot3, {
            toValue: 0.3,
            duration: 260,
            useNativeDriver: true,
          }),
        ]),
      ])
    )

    dotAnimation.start()

    const completeTimer = setTimeout(() => {
      dotAnimation.stop()

      setCompleted(true)

      Animated.parallel([
        Animated.spring(tickScale, {
          toValue: 1,
          friction: 5,
          tension: 90,
          useNativeDriver: true,
        }),

        Animated.timing(tickOpacity, {
          toValue: 1,
          duration: 250,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start()
    }, 2000)

    const exitTimer = setTimeout(() => {
      router.replace('/aac-home')
    }, 2800)

    return () => {
      dotAnimation.stop()
      clearTimeout(completeTimer)
      clearTimeout(exitTimer)
    }
  }, [])

  return (
    <View style={styles.container}>
      <View style={styles.descriptionWrapper}>
        <SendingDescriptionAic width={311} height={304} />
      </View>

      <View style={styles.statusWrapper}>
        {!completed ? (
          <View style={styles.dotsRow}>
            <Animated.View
              style={[
                styles.dot,
                {
                  opacity: dot1,
                  transform: [{ scale: dot1 }],
                },
              ]}
            />

            <Animated.View
              style={[
                styles.dot,
                {
                  opacity: dot2,
                  transform: [{ scale: dot2 }],
                },
              ]}
            />

            <Animated.View
              style={[
                styles.dot,
                {
                  opacity: dot3,
                  transform: [{ scale: dot3 }],
                },
              ]}
            />
          </View>
        ) : (
          <Animated.View
            style={[
              styles.tickCircle,
              {
                opacity: tickOpacity,
                transform: [{ scale: tickScale }],
              },
            ]}
          >
            <Text style={styles.tickText}>✓</Text>
          </Animated.View>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },

  descriptionWrapper: {
    position: 'absolute',
    left: 46,
    top: 139,
    width: 311,
    height: 304,
  },

  statusWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 595,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },

  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#000000',
  },

  tickCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tickText: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: -4,
  },
})