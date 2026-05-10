import { useEffect, useState } from 'react'
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity
} from 'react-native'

import * as ImagePicker from 'expo-image-picker'

import Tesseract from 'tesseract.js'

import { supabase } from '../src/lib/supabase'

type MedicineRecord = {
  id: string
  time_of_day: string
  image_url: string
}

export default function VerifyMedicineScreen() {
  const [records, setRecords] = useState<MedicineRecord[]>([])

  useEffect(() => {
    fetchRecords()
  }, [])

  const fetchRecords = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return

    const { data } = await supabase
      .from('medicine_registrations')
      .select('*')
      .eq('uploader_id', user.id)

    if (data) {
      setRecords(data)
    }
  }

  const extractText = async (imageUri: string) => {
    const result = await Tesseract.recognize(imageUri, 'eng')

    return result.data.text.toLowerCase()
  }

  const verifyMedicine = async (record: MedicineRecord) => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.5,
      })

      if (result.canceled) return

      const verificationUri = result.assets[0].uri

      const registeredText = await extractText(record.image_url)

      const verificationText = await extractText(verificationUri)

      console.log('REGISTERED:', registeredText)
      console.log('VERIFY:', verificationText)

      const matched =
        registeredText
          .split(' ')
          .some((word) => verificationText.includes(word))

      if (matched) {
        Alert.alert('✅ Match', 'Correct medicine detected.')
      } else {
        Alert.alert('❌ Mismatch', 'Medicine does not match.')
      }
    } catch (error: any) {
      Alert.alert('Error', error.message)
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Today's Medicine</Text>

      <Text style={styles.subtitle}>
        Take a photo to verify your medicine.
      </Text>

      {records.map((record) => (
        <TouchableOpacity
          key={record.id}
          style={styles.card}
          onPress={() => verifyMedicine(record)}
        >
          <Text style={styles.cardTitle}>
            {record.time_of_day.toUpperCase()}
          </Text>

          <Text style={styles.cardSubtitle}>
            Tap to verify with AI
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    padding: 24,
  },

  title: {
    fontSize: 42,
    fontWeight: '900',
    marginTop: 70,
    color: '#000',
  },

  subtitle: {
    fontSize: 18,
    color: '#64748B',
    marginTop: 10,
    marginBottom: 40,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 40,
    marginBottom: 24,
  },

  cardTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#000',
  },

  cardSubtitle: {
    fontSize: 18,
    color: '#64748B',
    marginTop: 10,
  },
})