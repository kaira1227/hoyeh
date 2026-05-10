import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

import AacStaffButton from '../images/aac-staff-button.svg'
import SeniorButton from '../images/senior-button.svg'
import WhoAreYou from '../images/who-are-you.svg'

export default function RoleSelectionScreen() {
  async function chooseRole(role: 'senior' | 'aac_staff') {
  await Haptics.impactAsync(
    Haptics.ImpactFeedbackStyle.Heavy
  )

  setTimeout(async () => {
    await Haptics.impactAsync(
      Haptics.ImpactFeedbackStyle.Heavy
    )
  }, 120)

  setTimeout(() => {
    router.push({
      pathname: '/login',
      params: { role },
    })
  }, 260)
}

  return (
    <View style={styles.container}>
      <View style={styles.titleWrapper}>
        <WhoAreYou width={246} height={46} />
      </View>

      <Pressable
        style={styles.seniorButton}
        onPress={() => chooseRole('senior')}
      >
        <SeniorButton width={144.42} height={232} />
      </Pressable>

      <Pressable
        style={styles.aacStaffButton}
        onPress={() => chooseRole('aac_staff')}
      >
        <AacStaffButton width={146.61} height={232} />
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

  titleWrapper: {
    position: 'absolute',
    left: 97,
    top: 237,
    width: 246,
    height: 46,
  },

  seniorButton: {
    position: 'absolute',
    left: 30,
    top: 310,
    width: 144.42,
    height: 232,
  },

  aacStaffButton: {
    position: 'absolute',
    left: 219.69,
    top: 310,
    width: 146.61,
    height: 232,
  },
})