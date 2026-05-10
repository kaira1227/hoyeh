import { router, useLocalSearchParams } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

import BackButton from '../images/back-button.svg'
import DemoButton from '../images/demo-button.svg'
import SingpassButton from '../images/singpass-button.svg'
import SingpassInformation from '../images/singpass-information.svg'

export default function LoginScreen() {
  const { role } = useLocalSearchParams<{ role: 'senior' | 'aac_staff' }>()

  function goBack() {
    router.replace('/role-selection')
  }

  function goDemoLogin() {
    router.push({
      pathname: '/demo-login',
      params: { role },
    })
  }

  function handleSingpassLogin() {
    // Placeholder for real Singpass flow later
    router.push({
      pathname: '/demo-login',
      params: { role },
    })
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backButton} onPress={goBack}>
        <BackButton width={43.2} height={43.2} />
      </Pressable>

      <View style={styles.singpassInfo}>
        <SingpassInformation width={298} height={402} />
      </View>

      <Pressable style={styles.singpassButton} onPress={handleSingpassLogin}>
        <SingpassButton width={323} height={48} />
      </Pressable>

      <Pressable style={styles.demoButton} onPress={goDemoLogin}>
        <DemoButton width={323} height={48} />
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

  singpassInfo: {
    position: 'absolute',
    left: 52,
    top: 139,
    width: 298,
    height: 402,
  },

  singpassButton: {
    position: 'absolute',
    left: 40,
    top: 563,
    width: 323,
    height: 48,
  },

  demoButton: {
    position: 'absolute',
    left: 40,
    top: 633,
    width: 323,
    height: 48,
  },
})