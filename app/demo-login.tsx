import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
    Alert,
    Pressable,
    StyleSheet,
    TextInput,
    View,
} from 'react-native'
import { supabase } from '../src/lib/supabase'

import BackButton from '../images/back-button.svg'
import EmailLabel from '../images/email.svg'
import EnterButton from '../images/enter-button.svg'
import InputField from '../images/input-field.svg'
import PasswordLabel from '../images/password.svg'

export default function DemoLoginScreen() {
  const { role } = useLocalSearchParams<{ role: 'senior' | 'aac_staff' }>()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  function goBack() {
    router.replace({
      pathname: '/login',
      params: { role },
    })
  }

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Missing details', 'Please enter email and password.')
      return
    }

    setLoading(true)

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error || !data.user) {
      setLoading(false)
      Alert.alert('Login failed', error?.message ?? 'Something went wrong.')
      return
    }

    try {
      if (role === 'senior') {
        const { data: medicineData, error: medicineError } = await supabase
          .from('medicine_registrations')
          .select('id')
          .eq('uploaded_by', data.user.id)

        if (medicineError) throw medicineError

        if (medicineData && medicineData.length > 0) {
  router.replace({
    pathname: '/loading-profile',
    params: { next: '/senior-home' },
  })
} else {
  router.replace({
    pathname: '/loading-profile',
    params: { next: '/medicine-setup' },
  })
}
      } else {
        router.replace({
  pathname: '/loading-profile',
  params: { next: '/aac-home' },
})
      }
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backButton} onPress={goBack}>
        <BackButton width={43.2} height={43.2} />
      </Pressable>

      <View style={styles.emailLabel}>
        <EmailLabel width={92} height={39} />
      </View>

      <View style={styles.emailInputWrapper}>
        <InputField width={323} height={48} />
        <TextInput
          style={styles.textInput}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder=""
        />
      </View>

      <View style={styles.passwordLabel}>
        <PasswordLabel width={152} height={39} />
      </View>

      <View style={styles.passwordInputWrapper}>
        <InputField width={323} height={48} />
        <TextInput
          style={styles.textInput}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder=""
        />
      </View>

      <Pressable
        style={styles.enterButton}
        onPress={handleLogin}
        disabled={loading}
      >
        <EnterButton width={323} height={48} />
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
  },

  emailLabel: {
    position: 'absolute',
    left: 57,
    top: 174,
    width: 92,
    height: 39,
  },

  emailInputWrapper: {
    position: 'absolute',
    left: 40,
    top: 220,
    width: 323,
    height: 48,
  },

  passwordLabel: {
    position: 'absolute',
    left: 57,
    top: 287,
    width: 152,
    height: 39,
  },

  passwordInputWrapper: {
    position: 'absolute',
    left: 40,
    top: 333,
    width: 323,
    height: 48,
  },

  enterButton: {
    position: 'absolute',
    left: 40,
    top: 413,
    width: 323,
    height: 48,
  },

  textInput: {
    position: 'absolute',
    left: 18,
    top: 0,
    width: 287,
    height: 48,
    fontSize: 18,
    fontWeight: '600',
    color: '#111111',
    paddingVertical: 0,
  },
})