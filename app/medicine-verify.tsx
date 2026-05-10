import * as ImagePicker from 'expo-image-picker'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { compareMedicineWithSeaLion } from '../src/lib/medicineAi'
import { supabase } from '../src/lib/supabase'

import BackButton from '../images/back-button.svg'
import CameraButton from '../images/camera-button.svg'
import MedicationTasks from '../images/medication-tasks.svg'
import SubmitVerificationButton from '../images/submit-verification-button.svg'

type MedicineAiResult = {
  match: boolean
  confidence: number
  reason: string
}

export default function MedicineVerifyScreen() {
  const { registrationId, timeOfDay, imageUrl } = useLocalSearchParams<{
    registrationId: string
    timeOfDay: string
    imageUrl: string
  }>()

  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  async function addPointsToProfile(userId: string, earnedPoints: number) {
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('points')
      .eq('id', userId)
      .maybeSingle()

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

  async function openCameraOrGallery() {
    Alert.alert('Verify medicine', 'Choose photo source.', [
      {
        text: 'Take Photo',
        onPress: takePhoto,
      },
      {
        text: 'Choose From Gallery',
        onPress: chooseFromGallery,
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ])
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync()

    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow camera access.')
      return
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      allowsEditing: true,
    })

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri)
    }
  }

  async function chooseFromGallery() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()

    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow photo access.')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
    })

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri)
    }
  }

  async function safelyCompareMedicine(params: {
    registeredImageUrl: string
    verificationImageUrl: string
  }): Promise<MedicineAiResult> {
    try {
      const result = await compareMedicineWithSeaLion(params)

      return {
        match: Boolean(result?.match),
        confidence:
          typeof result?.confidence === 'number'
            ? result.confidence
            : 0,
        reason:
          typeof result?.reason === 'string'
            ? result.reason
            : 'Medicine check completed.',
      }
    } catch (error) {
      console.log('Medicine AI failed:', error)

      return {
        match: false,
        confidence: 0,
        reason:
          'AI could not clearly verify the medicine. Please retake the photo with the medicine clearly visible.',
      }
    }
  }

  async function submitVerification() {
    if (!selectedImage) {
      Alert.alert('Missing photo', 'Please take or upload a medicine photo.')
      return
    }

    if (!registrationId || !timeOfDay || !imageUrl) {
      Alert.alert(
        'Missing medicine setup',
        'Please set up your medicine again before verifying.'
      )
      return
    }

    setChecking(true)

    try {
      const earnedPoints = 30

      const { data: userData, error: userError } = await supabase.auth.getUser()

      if (userError) throw userError

      if (!userData.user) {
        throw new Error('User not logged in.')
      }

      const response = await fetch(selectedImage)
      const blob = await response.blob()

      const filePath = `verification/${userData.user.id}/${Date.now()}-${timeOfDay}.jpg`

      const { error: uploadError } = await supabase.storage
        .from('medicine-images')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        })

      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage
        .from('medicine-images')
        .getPublicUrl(filePath)

      const aiResult = await safelyCompareMedicine({
        registeredImageUrl: imageUrl,
        verificationImageUrl: publicUrlData.publicUrl,
      })

      const { error: insertError } = await supabase
        .from('medicine_verifications')
        .insert({
          registration_id: registrationId,
          uploaded_by: userData.user.id,
          time_of_day: timeOfDay,
          verification_image_url: publicUrlData.publicUrl,
          ai_match: aiResult.match,
          ai_confidence: aiResult.confidence,
          ai_reason: aiResult.reason,
        })

      if (insertError) throw insertError

      if (!aiResult.match) {
        Alert.alert('Verification not confirmed', aiResult.reason)
        return
      }

      await addPointsToProfile(userData.user.id, earnedPoints)

      Alert.alert(
        'Verified!',
        `Medicine verified. You earned ${earnedPoints} points.`,
        [
          {
            text: 'Back Home',
            onPress: () => router.replace('/senior-home'),
          },
        ]
      )
    } catch (error: any) {
      console.log('Medicine verification failed:', error)

      Alert.alert(
        'Verification failed',
        error.message ?? 'Something went wrong.'
      )
    } finally {
      setChecking(false)
    }
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <BackButton width={43.2} height={43.2} />
      </Pressable>

      <View style={styles.medicationTasks}>
        <MedicationTasks width={359} height={83} />
      </View>

      <Pressable
        style={styles.cameraArea}
        onPress={openCameraOrGallery}
        disabled={checking}
      >
        {selectedImage ? (
          <Image
            source={{ uri: selectedImage }}
            style={styles.selectedImage}
            resizeMode="cover"
          />
        ) : (
          <CameraButton width={263} height={309} />
        )}
      </Pressable>

      <Pressable
        style={[styles.submitButton, checking && styles.disabledButton]}
        onPress={submitVerification}
        disabled={checking}
      >
        <SubmitVerificationButton width={323} height={48} />
      </Pressable>

      {checking && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#000000" />
          <Text style={styles.loadingText}>checking medicine...</Text>
        </View>
      )}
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

  medicationTasks: {
    position: 'absolute',
    left: 26,
    top: 144,
    width: 359,
    height: 83,
  },

  cameraArea: {
    position: 'absolute',
    left: 70,
    top: 264,
    width: 263,
    height: 309,
    overflow: 'hidden',
    borderRadius: 20,
  },

  selectedImage: {
    width: 263,
    height: 309,
    borderRadius: 20,
  },

  submitButton: {
    position: 'absolute',
    left: 46,
    top: 594,
    width: 323,
    height: 48,
  },

  disabledButton: {
    opacity: 0.5,
  },

  loadingOverlay: {
    position: 'absolute',
    left: 70,
    right: 70,
    top: 670,
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 12,
    fontSize: 18,
    fontWeight: '900',
    color: '#000000',
  },
})