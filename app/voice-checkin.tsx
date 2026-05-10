import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { cleanTranscript } from '../src/lib/cleanTranscript'
import { summariseConversation } from '../src/lib/summariseConversation'
import { supabase } from '../src/lib/supabase'
import {
  normalizePreferredLanguage,
  transcribeAudio,
} from '../src/lib/transcribeAudio'

import BackButton from '../images/back-button.svg'
import MicButton from '../images/mic-button.svg'

type ChatMessage = {
  role: 'ai' | 'senior'
  text: string
}

export default function VoiceCheckInScreen() {
  const [recording, setRecording] = useState<Audio.Recording | null>(null)
  const [uploading, setUploading] = useState(false)

  const pulse = useRef(new Animated.Value(1)).current

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'ai',
      text: 'Hi! I’m HoYeh. Hold the mic and tell me how you are feeling today.',
    },
  ])

  useEffect(() => {
    if (recording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1.08,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start()
    } else {
      pulse.setValue(1)
    }
  }, [recording])

  useEffect(() => {
    return () => {
      resetAudioMode()
    }
  }, [])

  async function resetAudioMode() {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      })
    } catch (error) {
      console.log('Reset audio mode error:', error)
    }
  }

  async function prepareRecordingMode() {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    })

    await new Promise((resolve) => setTimeout(resolve, 250))

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      interruptionModeIOS: InterruptionModeIOS.DoNotMix,
      interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    })
  }

  async function startRecording() {
    try {
      if (uploading || recording) return

      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)

      const permission = await Audio.requestPermissionsAsync()

      if (!permission.granted) {
        Alert.alert('Permission needed', 'Please allow microphone access.')
        return
      }

      await prepareRecordingMode()

      const result = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      )

      setRecording(result.recording)
    } catch (error: any) {
      console.log('Recording start error:', error)

      await resetAudioMode()

      Alert.alert(
        'Recording failed',
        error.message ?? 'Please try again.'
      )
    }
  }

  async function stopRecordingAndSend() {
    if (!recording || uploading) return

    const currentRecording = recording
    setRecording(null)

    try {
      setUploading(true)

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)

      await currentRecording.stopAndUnloadAsync()
      await resetAudioMode()

      const audioUri = currentRecording.getURI()

      if (!audioUri) {
        throw new Error('No audio recorded.')
      }

      const { data: userData, error: userError } = await supabase.auth.getUser()

      if (userError) throw userError

      const user = userData.user

      if (!user) {
        throw new Error('User not logged in.')
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('preferred_language')
        .eq('id', user.id)
        .maybeSingle()

      if (profileError) {
        console.log('Profile fetch error:', profileError)
      }

      const preferredLanguage = normalizePreferredLanguage(
        profile?.preferred_language ?? 'en'
      )

      const rawTranscript = await transcribeAudio({
        audioUri,
        preferredLanguage,
      })

      let cleanedTranscript = rawTranscript

      try {
        cleanedTranscript = await cleanTranscript({
          transcript: rawTranscript,
          preferredLanguage,
        })
      } catch (cleanError) {
        console.log('Clean transcript failed:', cleanError)
      }

      const safeTranscript =
        cleanedTranscript || rawTranscript || '(No speech detected)'

      setMessages((prev) => [
        ...prev,
        {
          role: 'senior',
          text: safeTranscript,
        },
      ])

      const aiResult = await summariseConversation({
        transcript: safeTranscript,
        preferredLanguage,
      })

      const aiReply =
        aiResult.reply_to_senior ??
        'Thank you for sharing. I have sent your check-in to AAC staff.'

      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: aiReply,
        },
      ])

      const audioResponse = await fetch(audioUri)
      const blob = await audioResponse.blob()

      const filePath = `voice/${user.id}/${Date.now()}.m4a`

      const { error: uploadError } = await supabase.storage
        .from('voice-recordings')
        .upload(filePath, blob, {
          contentType: 'audio/m4a',
          upsert: true,
        })

      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage
        .from('voice-recordings')
        .getPublicUrl(filePath)

      const { error: insertError } = await supabase
        .from('voice_conversations')
        .insert({
          user_id: user.id,
          audio_url: publicUrlData.publicUrl,
          transcript: safeTranscript,
          raw_transcript: rawTranscript,
          ai_summary:
            aiResult.summary ??
            'Senior completed a check-in. Manual review recommended.',
          staff_narrative:
            aiResult.staff_narrative ??
            'Senior completed a check-in. Manual review recommended.',
          key_complaints: aiResult.key_complaints ?? [],
          ai_flags: aiResult.flags ?? [],
          suggested_services:
            aiResult.suggested_services ?? ['Routine AAC monitoring'],
          preferred_language: preferredLanguage,
        })

      if (insertError) throw insertError
    } catch (error: any) {
      console.log('Voice check-in error:', error)

      Alert.alert(
        'Conversation failed',
        error.message ?? 'Something went wrong.'
      )
    } finally {
      await resetAudioMode()
      setUploading(false)
    }
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <BackButton width={43.2} height={43.2} />
      </Pressable>

      <View style={styles.header}>
        <Text style={styles.title}>talk to HoYeh</Text>
        <Text style={styles.subtitle}>
          hold the mic, speak, then release
        </Text>
      </View>

      <ScrollView
        style={styles.chatContainer}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((message, index) => (
          <View
            key={`${message.role}-${index}`}
            style={[
              styles.messageBubble,
              message.role === 'senior'
                ? styles.seniorBubble
                : styles.aiBubble,
            ]}
          >
            <Text style={styles.messageText}>
              {message.text}
            </Text>
          </View>
        ))}

        {uploading && (
          <View style={[styles.messageBubble, styles.aiBubble]}>
            <Text style={styles.messageText}>
              HoYeh is listening and writing your care notes...
            </Text>
          </View>
        )}
      </ScrollView>

      <Animated.View
        style={[
          styles.micWrapper,
          {
            transform: [{ scale: pulse }],
          },
        ]}
      >
        <Pressable
          onPressIn={startRecording}
          onPressOut={stopRecordingAndSend}
          disabled={uploading}
        >
          <MicButton width={190} height={190} />
        </Pressable>
      </Animated.View>

      <Text style={styles.statusText}>
        {recording
          ? 'listening... release to send'
          : uploading
            ? 'processing...'
            : 'hold mic to speak'}
      </Text>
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

  header: {
    position: 'absolute',
    left: 32,
    right: 32,
    top: 135,
    alignItems: 'center',
  },

  title: {
    fontSize: 40,
    fontWeight: '900',
    color: '#000000',
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 21,
    color: '#000000',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 28,
  },

  chatContainer: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: 250,
    height: 360,
  },

  chatContent: {
    paddingBottom: 24,
  },

  messageBubble: {
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 14,
    maxWidth: '88%',
  },

  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FCF4E9',
    borderWidth: 3,
    borderColor: '#CFA57B',
  },

  seniorBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#E5E7EB',
  },

  messageText: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700',
    color: '#000000',
  },

  micWrapper: {
    position: 'absolute',
    left: 106,
    top: 630,
    width: 190,
    height: 190,
    zIndex: 10,
  },

  statusText: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 815,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '900',
    color: '#000000',
  },
})