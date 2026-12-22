const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  || import.meta.env.VITE_SUPABASE_ANON_KEY
)?.trim()

function isServiceRoleKey(key) {
  if (/^sb_secret_/i.test(key)) return true

  const payload = key.split('.')[1]
  if (!payload) return false

  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    return JSON.parse(window.atob(paddedBase64)).role === 'service_role'
  } catch {
    return false
  }
}

function isHttpUrl(value) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

let supabaseConfigurationError = ''
if (!supabaseUrl) {
  supabaseConfigurationError = 'Add VITE_SUPABASE_URL to frontend/.env.local.'
} else if (!isHttpUrl(supabaseUrl)) {
  supabaseConfigurationError = 'VITE_SUPABASE_URL must be a valid HTTP or HTTPS URL.'
} else if (!supabaseKey) {
  supabaseConfigurationError = 'Add a Supabase publishable or anon key to frontend/.env.local.'
} else if (isServiceRoleKey(supabaseKey)) {
  supabaseConfigurationError = 'A secret/service_role key cannot be used in the frontend. Use a publishable or anon key.'
}

export const isSupabaseConfigured = !supabaseConfigurationError
export { supabaseConfigurationError }

let supabaseClientPromise

export function getSupabaseClient() {
  if (!isSupabaseConfigured) {
    return Promise.reject(new Error(supabaseConfigurationError))
  }

  if (!supabaseClientPromise) {
    supabaseClientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) => createClient(supabaseUrl, supabaseKey))
      .catch((error) => {
        supabaseClientPromise = undefined
        throw error
      })
  }

  return supabaseClientPromise
}
