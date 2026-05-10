import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import {
    Alert,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native'

import { supabase } from '../src/lib/supabase'

import BackButton from '../images/back-button.svg'

export default function AccountScreen() {
  const [name, setName] = useState('Senior User')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    try {
      const { data: userData } = await supabase.auth.getUser()

      if (!userData.user) return

      setEmail(userData.user.email ?? '')

      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', userData.user.id)
        .maybeSingle()

      if (data?.full_name) {
        setName(data.full_name)
      }
    } catch (error) {
      console.log(error)
    }
  }

  async function sendMatterToAAC() {
    if (!message.trim()) {
      Alert.alert('Please type your message', 'Tell AAC what you need help with.')
      return
    }

    try {
      setSending(true)

      const { data: userData } = await supabase.auth.getUser()

      if (!userData.user) {
        throw new Error('User not logged in.')
      }

      const { error } = await supabase
        .from('aac_matters')
        .insert({
          user_id: userData.user.id,
          message: message.trim(),
          status: 'new',
        })

      if (error) throw error

      setMessage('')

      Alert.alert(
        'Sent to AAC',
        'Your message has been sent. AAC staff will review it.'
      )
    } catch (error: any) {
      console.log(error)
      Alert.alert('Unable to send', error.message ?? 'Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <BackButton width={43.2} height={43.2} />
      </Pressable>

      <View style={styles.profileSection}>
        <View style={styles.profileImage}>
          <Text style={styles.profileInitial}>
            {name.charAt(0).toUpperCase()}
          </Text>
        </View>

        <Text style={styles.name}>{name}</Text>

        {!!email && (
          <Text style={styles.email}>{email}</Text>
        )}
      </View>

      <View style={styles.card}>
        <Pressable
          style={styles.menuButton}
          onPress={() => Alert.alert('Settings', 'Settings page coming next.')}
        >
          <Text style={styles.menuTitle}>Settings</Text>
          <Text style={styles.menuSubtitle}>
            Manage language, account and preferences
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Send matter to AAC</Text>

        <Text style={styles.sectionSubtitle}>
          Tell AAC staff if you need help, have a concern, or want someone to contact you.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Type your message here..."
          placeholderTextColor="#9CA3AF"
          value={message}
          onChangeText={setMessage}
          multiline
        />

        <Pressable
          style={[
            styles.sendButton,
            sending && styles.sendButtonDisabled,
          ]}
          onPress={sendMatterToAAC}
          disabled={sending}
        >
          <Text style={styles.sendButtonText}>
            {sending ? 'Sending...' : 'Send to AAC'}
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8E7',
    paddingHorizontal: 24,
    paddingTop: 65,
  },

  backButton: {
    width: 43.2,
    height: 43.2,
  },

  profileSection: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 28,
  },

  profileImage: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: '#F4C77B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#8B6B44',
  },

  profileInitial: {
    fontSize: 58,
    fontWeight: '900',
    color: '#000000',
  },

  name: {
    fontSize: 30,
    fontWeight: '900',
    color: '#000000',
    marginTop: 16,
  },

  email: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
    marginTop: 4,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 22,
    marginBottom: 18,
    borderWidth: 3,
    borderColor: '#CFA57B',
  },

  menuButton: {
    width: '100%',
  },

  menuTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#000000',
  },

  menuSubtitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
    lineHeight: 22,
    marginTop: 6,
  },

  sectionTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#000000',
  },

  sectionSubtitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 16,
  },

  input: {
    minHeight: 130,
    backgroundColor: '#F9FAFB',
    borderRadius: 22,
    padding: 18,
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
    textAlignVertical: 'top',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },

  sendButton: {
    backgroundColor: '#A30000',
    borderRadius: 22,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },

  sendButtonDisabled: {
    opacity: 0.6,
  },

  sendButtonText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
})