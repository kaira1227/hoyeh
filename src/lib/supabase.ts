import 'react-native-url-polyfill/auto'

import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://zvesgntwzwsluioijppp.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2ZXNnbnR3endzbHVpb2lqcHBwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzMjE4NTEsImV4cCI6MjA5Mzg5Nzg1MX0.ErD5Hw9rqBiDl_H1FtIWVnHAeig-9UvIPTZXaB05Zi4'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})