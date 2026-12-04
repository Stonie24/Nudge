import { useState, useMemo } from 'react'
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import { AppText as Text } from '../../components/AppText'
import { GoogleSignInButton } from '../../components/GoogleSignInButton'
import { AppleSignInButton } from '../../components/AppleSignInButton'
import { InlineFormError } from '../../components/InlineFormError'
import { Link, useLocalSearchParams } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { useOAuthSignIn } from '../../hooks/useOAuthSignIn'
import { getAuthErrorMessage } from '../../lib/authErrors'
import { useTheme } from '../../lib/ThemeContext'
import type { Colors } from '../../lib/theme'
import { space, radius } from '../../lib/theme'
import { displayFont } from '../../lib/fonts'

// Dev-only quick sign-in — never available in a production build. Reads from
// .env (gitignored) rather than hardcoding a credential in source.
const DEV_LOGIN_EMAIL = process.env.EXPO_PUBLIC_DEV_LOGIN_EMAIL
const DEV_LOGIN_PASSWORD = process.env.EXPO_PUBLIC_DEV_LOGIN_PASSWORD
const DEV_LOGIN_ENABLED = __DEV__ && !!DEV_LOGIN_EMAIL && !!DEV_LOGIN_PASSWORD

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [devLoading, setDevLoading] = useState(false)
  // Set by app/(auth)/callback.tsx when a web OAuth redirect comes back with an error.
  const { oauthError } = useLocalSearchParams<{ oauthError?: string }>()
  const [error, setError] = useState<string | null>(
    oauthError ? "We couldn't finish signing you in. Please try again." : null,
  )
  const { loading: oauthLoading, signIn } = useOAuthSignIn(setError)
  const anyLoading = loading || devLoading || !!oauthLoading

  const { colors } = useTheme()
  const styles = useMemo(() => createStyles(colors), [colors])

  function handleChangeEmail(value: string) {
    setEmail(value)
    setError(null)
  }

  function handleChangePassword(value: string) {
    setPassword(value)
    setError(null)
  }

  async function handleLogin() {
    setError(null)

    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)

    if (signInError) setError(getAuthErrorMessage(signInError))
    // on success, _layout.tsx AuthGate redirects to /(tabs)/
  }

  async function handleDevLogin() {
    if (!DEV_LOGIN_EMAIL || !DEV_LOGIN_PASSWORD) return
    setError(null)
    setDevLoading(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: DEV_LOGIN_EMAIL,
      password: DEV_LOGIN_PASSWORD,
    })
    setDevLoading(false)
    if (signInError) setError(getAuthErrorMessage(signInError))
  }

  return (
    <View style={styles.container}>
      <View style={styles.inner}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.dot} />
          <Text style={styles.logo}>nudge</Text>
          <Text style={styles.tagline}>Welcome back</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <InlineFormError message={error} />

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor={colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              accessibilityLabel="Email"
              returnKeyType="next"
              value={email}
              onChangeText={handleChangeEmail}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Your password"
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              accessibilityLabel="Password"
              returnKeyType="go"
              onSubmitEditing={handleLogin}
              value={password}
              onChangeText={handleChangePassword}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, anyLoading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={anyLoading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={colors.btnPrimaryText} />
              : <Text style={styles.buttonText}>Log in</Text>
            }
          </TouchableOpacity>

          <GoogleSignInButton
            loading={oauthLoading === 'google'}
            disabled={anyLoading && oauthLoading !== 'google'}
            onPress={() => signIn('google')}
          />
          <AppleSignInButton
            loading={oauthLoading === 'apple'}
            disabled={anyLoading && oauthLoading !== 'apple'}
            onPress={() => signIn('apple')}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Link href="/(auth)/signup">
            <Text style={styles.footerLink}>Sign up</Text>
          </Link>
        </View>

        {DEV_LOGIN_ENABLED && (
          <TouchableOpacity
            style={styles.devBtn}
            onPress={handleDevLogin}
            disabled={anyLoading}
            activeOpacity={0.7}
          >
            {devLoading
              ? <ActivityIndicator color={colors.textSecondary} size="small" />
              : <Text style={styles.devBtnText}>Dev: sign in as test user</Text>
            }
          </TouchableOpacity>
        )}

      </View>
    </View>
  )
}

function createStyles(c: Colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
    },
    inner: {
      flex: 1,
      justifyContent: 'center',
      // Keep the form a readable width on desktop/web instead of stretching edge to edge.
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
      paddingHorizontal: space.xxl,
      paddingBottom: 40,
    },
    header: {
      alignItems: 'center',
      marginBottom: space.huge,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: c.accent,
      marginBottom: space.md,
    },
    logo: {
      fontFamily: displayFont.bold,
      fontSize: 36,
      fontWeight: '700',
      color: c.text,
      letterSpacing: -1,
      marginBottom: space.sm,
    },
    tagline: {
      fontSize: 15,
      color: c.textSecondary,
      fontWeight: '300',
    },
    form: {
      gap: space.lg,
    },
    field: {
      gap: space.sm,
    },
    label: {
      fontSize: 13,
      fontWeight: '500',
      color: c.textSecondary,
      marginLeft: 2,
    },
    input: {
      height: 50,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.md,
      paddingHorizontal: space.lg,
      fontSize: 15,
      color: c.text,
      backgroundColor: c.inputBg,
    },
    button: {
      height: 52,
      backgroundColor: c.btnPrimary,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: space.sm,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    buttonText: {
      color: c.btnPrimaryText,
      fontSize: 15,
      fontWeight: '500',
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: space.xxxl,
    },
    footerText: {
      fontSize: 14,
      color: c.textSecondary,
    },
    footerLink: {
      fontSize: 14,
      color: c.accentText,
      fontWeight: '500',
    },
    devBtn: {
      marginTop: space.xl,
      paddingVertical: space.sm,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.warning,
      borderRadius: radius.sm,
    },
    devBtnText: {
      fontSize: 12,
      color: c.warning,
      fontWeight: '500',
    },
  })
}
