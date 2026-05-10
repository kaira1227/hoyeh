import * as ImagePicker from 'expo-image-picker'
import { router } from 'expo-router'
import { useState } from 'react'
import {
    Alert,
    Image,
    ImageBackground,
    Pressable,
    StyleSheet,
    View,
} from 'react-native'

import { supabase } from '../src/lib/supabase'

import AfternoonButton from '../images/afternoon-button.svg'
import BackButton from '../images/back-button.svg'
import CameraButton from '../images/camera-button.svg'
import MorningButton from '../images/morning-button.svg'
import SubmitButton from '../images/submit-button.svg'
import TitleDescriptionCamera from '../images/title-description-camera.svg'

type TimeOfDay = 'morning' | 'afternoon' | 'evening'

export default function MedicineSetupScreen() {
  const [selectedTime, setSelectedTime] = useState<TimeOfDay>('morning')
  const [uploading, setUploading] = useState(false)

  const [images, setImages] = useState<Record<TimeOfDay, string | null>>({
    morning: null,
    afternoon: null,
    evening: null,
  })

  function selectTime(time: TimeOfDay) {
    setSelectedTime(time)
  }

  function getButtonStyle(time: TimeOfDay) {
    if (selectedTime === time && images[time]) {
      return styles.selectedCompletedTimeButton
    }

    if (images[time]) {
      return styles.completedTimeButton
    }

    if (selectedTime === time) {
      return styles.selectedTimeButton
    }

    return styles.unselectedTimeButton
  }

  function moveToNextAvailableTime(
    current: TimeOfDay,
    updatedImages: Record<TimeOfDay, string | null>
  ) {
    const order: TimeOfDay[] = ['morning', 'afternoon', 'evening']
    const currentIndex = order.indexOf(current)

    const nextTime =
      order.slice(currentIndex + 1).find((time) => !updatedImages[time]) ??
      order.find((time) => !updatedImages[time])

    if (nextTime) {
      setSelectedTime(nextTime)
    }
  }

  async function openCameraOrGallery() {
    if (images[selectedTime]) return

    Alert.alert(
      `Add ${selectedTime} medicine`,
      'Choose how you want to add the medicine photo.',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose From Gallery', onPress: chooseFromGallery },
        { text: 'Cancel', style: 'cancel' },
      ]
    )
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync()

    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow camera access.')
      return
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 1,
      allowsEditing: true,
    })

    if (!result.canceled) {
      saveImage(result.assets[0].uri)
    }
  }

  async function chooseFromGallery() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()

    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow photo library access.')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsEditing: true,
    })

    if (!result.canceled) {
      saveImage(result.assets[0].uri)
    }
  }

  function saveImage(uri: string) {
    const currentTime = selectedTime

    const updatedImages = {
      ...images,
      [currentTime]: uri,
    }

    setImages(updatedImages)

    setTimeout(() => {
      moveToNextAvailableTime(currentTime, updatedImages)
    }, 150)
  }

  async function handleSubmit() {
    const selectedImages = Object.entries(images).filter(
      ([, uri]) => uri !== null
    ) as [TimeOfDay, string][]

    if (selectedImages.length === 0) {
      Alert.alert(
        'No medicine photos',
        'Please upload at least one medicine photo.'
      )
      return
    }

    setUploading(true)

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError || !userData.user) {
        throw new Error('User not logged in.')
      }

      for (const [timeOfDay, uri] of selectedImages) {
        const response = await fetch(uri)
        const blob = await response.blob()

        const filePath = `medicine/${userData.user.id}/${Date.now()}-${timeOfDay}.jpg`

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

        const { error: insertError } = await supabase
          .from('medicine_registrations')
          .insert({
            uploaded_by: userData.user.id,
            time_of_day: timeOfDay,
            image_url: publicUrlData.publicUrl,
          })

        if (insertError) throw insertError
      }

      router.replace('/senior-home')
    } catch (error: any) {
      Alert.alert('Upload failed', error.message ?? 'Something went wrong.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <BackButton width={43.2} height={43.2} />
      </Pressable>

      <View style={styles.titleDescription}>
        <TitleDescriptionCamera width={359} height={120} />
      </View>

      <Pressable
        style={styles.cameraArea}
        onPress={openCameraOrGallery}
        disabled={uploading}
      >
        {images[selectedTime] ? (
          <Image
            source={{ uri: images[selectedTime] }}
            style={styles.selectedImage}
            resizeMode="cover"
          />
        ) : (
          <CameraButton width={263} height={309} />
        )}
      </Pressable>

      <Pressable
        style={[styles.morningButton, getButtonStyle('morning')]}
        onPress={() => selectTime('morning')}
        disabled={uploading}
      >
        <MorningButton width={323} height={48} />
      </Pressable>

      <Pressable
        style={[styles.afternoonButton, getButtonStyle('afternoon')]}
        onPress={() => selectTime('afternoon')}
        disabled={uploading}
      >
        <AfternoonButton width={323} height={48} />
      </Pressable>

      <Pressable
        style={[styles.eveningButton, getButtonStyle('evening')]}
        onPress={() => selectTime('evening')}
        disabled={uploading}
      >
        <ImageBackground
          source={require('../images/evening-button.png')}
          style={styles.pngButton}
          resizeMode="contain"
        />
      </Pressable>

      <Pressable
        style={[styles.submitButton, uploading && styles.disabledButton]}
        onPress={handleSubmit}
        disabled={uploading}
      >
        <SubmitButton width={323} height={48} />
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

  titleDescription: {
    position: 'absolute',
    left: 26,
    top: 116,
    width: 359,
    height: 120,
  },

  cameraArea: {
    position: 'absolute',
    left: 70,
    top: 264,
    width: 263,
    height: 309,
    overflow: 'hidden',
  },

  selectedImage: {
    width: 263,
    height: 309,
    borderRadius: 20,
  },

  morningButton: {
    position: 'absolute',
    left: 40,
    top: 592,
    width: 323,
    height: 48,
  },

  afternoonButton: {
    position: 'absolute',
    left: 40,
    top: 662,
    width: 323,
    height: 48,
  },

  eveningButton: {
    position: 'absolute',
    left: 40,
    top: 732,
    width: 323,
    height: 48,
  },

  submitButton: {
    position: 'absolute',
    left: 40,
    top: 802,
    width: 323,
    height: 48,
  },

  pngButton: {
    width: 323,
    height: 48,
  },

  unselectedTimeButton: {
    opacity: 0.35,
  },

  selectedTimeButton: {
    opacity: 1,
    transform: [{ scale: 1.02 }],
  },

  completedTimeButton: {
    opacity: 0.2,
  },

  selectedCompletedTimeButton: {
    opacity: 0.45,
    transform: [{ scale: 1.02 }],
  },

  disabledButton: {
    opacity: 0.5,
  },
})