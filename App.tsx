import { useEffect } from 'react'
import { Text, View } from 'react-native'

import { supabase } from './src/lib/supabase'

export default function App() {
  useEffect(() => {
    testConnection()
  }, [])

  async function testConnection() {
    const { data, error } = await supabase
      .from('seniors')
      .select('*')

    console.log('DATA:', data)
    console.log('ERROR:', error)
  }

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Text>HoYeh connected to Supabase</Text>
    </View>
  )
}