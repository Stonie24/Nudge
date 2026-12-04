import { useState, useMemo } from 'react'
import { Link, useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { useOAuthSignIn } from '../../hooks/useOAuthSignIn'
import { getAuthErrorMessage } from '../../lib/authErrors'
import React from 'react'
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { AppText as Text } from '../../components/AppText'
import { GoogleSignInButton } from '../../components/GoogleSignInButton'
import { AppleSignInButton } from '../../components/AppleSignInButton'
import { InlineFormError } from '../../components/InlineFormError'
import { useTheme } from '../../lib/ThemeContext'
import type { Colors } from '../../lib/theme'
import { space, radius } from '../../lib/theme'
import { displayFont } from '../../lib/fonts'

export default function SignupScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { loading: oauthLoading, signIn } = useOAuthSignIn(setError)
  const anyLoading = loading || !!oauthLoading
  const router = useRouter()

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

  function handleChangeConfirm(value: string) {
    setConfirm(value)
    setError(null)
  }

  async function handleSignup() {
    setError(null)

    if (!email || !password || !confirm) {
      setError('Please fill in all fields.')
      return
    }
    if (password !== confirm) {
      setError('Your passwords don\'t match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    const { error: signUpError } = await supabase.auth.signUp({ email, password })
    setLoading(false)

    if (signUpError) {
      setError(getAuthErrorMessage(signUpError))
    } else {
      Alert.alert(
        'Check your email',
        'We sent you a confirmation link. Once confirmed, you can log in.',
        [{ text: 'OK', onPress: () => router.replace('/(auth)/login') }]
      )
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.dot} />
          <Text style={styles.logo}>nudge</Text>
          <Text style={styles.tagline}>Create your account</Text>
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
              placeholder="At least 6 characters"
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              accessibilityLabel="Password"
              returnKeyType="next"
              value={password}
              onChangeText={handleChangePassword}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Confirm password</Text>
            <TextInput
              style={styles.input}
              placeholder="Type it again"
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              accessibilityLabel="Confirm password"
              returnKeyType="go"
              onSubmitEditing={handleSignup}
              value={confirm}
              onChangeText={handleChangeConfirm}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, anyLoading && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={anyLoading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={colors.btnPrimaryText} />
              : <Text style={styles.buttonText}>Create account</Text>
            }
          </TouchableOpacity>

          <Text style={styles.hint}>
            By signing up you agree to our terms of service and privacy policy.
          </Text>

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
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/login">
            <Text style={styles.footerLink}>Log in</Text>
          </Link>
        </View>

      </View>
    </KeyboardAvoidingView>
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
      marginBottom: space.xxxl,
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
      gap: space.md,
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
    hint: {
      fontSize: 11,
      color: c.textMuted,
      textAlign: 'center',
      lineHeight: 16,
      marginTop: space.xs,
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
  })
}
