import React, { useState, useMemo } from 'react'
import {
  View,
  TouchableOpacity,
  Switch,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native'
import { AppText as Text } from '../../components/AppText'
import { Icon } from '../../components/Icon'
import { Avatar } from '../../components/Avatar'
import { useAuth } from '../../hooks/useAuth'
import { useTasks } from '../../hooks/useTasks'
import { useStreak } from '../../hooks/useStreak'
import { useAvatarUpload } from '../../hooks/useAvatarUpload'
import { useGoogleCalendarAuth } from '../../hooks/useGoogleCalendarAuth'
import { useTheme } from '../../lib/ThemeContext'
import { showAlert } from '../../lib/alert'
import { getAvatarUrl } from '../../lib/avatar'
import { FeedbackSheet } from '../../components/FeedbackSheet'
import { DeleteAccountSheet } from '../../components/DeleteAccountSheet'
import { useNudgeNotifications, NUDGE_TIME_LABELS, supportsNotifications } from '../../hooks/usePushNotifications'
import type { NudgeTime } from '../../hooks/usePushNotifications'
import type { Colors } from '../../lib/theme'
import { space, radius, shadow } from '../../lib/theme'
import { displayFont } from '../../lib/fonts'
import { analyticsAvailable, useAnalyticsOptIn } from '../../lib/analytics'

function SettingRow({
  label,
  value,
  onPress,
  destructive = false,
  colors,
}: {
  label: string
  value?: string
  onPress?: () => void
  destructive?: boolean
  colors: Colors
}) {
  const styles = useMemo(() => createStyles(colors), [colors])
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={onPress ? 0.6 : 1}
      disabled={!onPress}
    >
      <Text style={[styles.rowLabel, destructive && styles.rowLabelDestructive]}>
        {label}
      </Text>
      {value && <Text style={styles.rowValue}>{value}</Text>}
      {onPress && !destructive && <Icon name="chevron" size={18} color={colors.textFaint} strokeWidth={1.8} />}
    </TouchableOpacity>
  )
}

export default function SettingsScreen() {
  const { user, signOut, deleteAccount } = useAuth()
  const { data: tasks } = useTasks()
  const { streak } = useStreak()
  const { isDark, toggle, colors } = useTheme()
  const styles = useMemo(() => createStyles(colors), [colors])
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const { prefs, loading: notifLoading, enable, disable, changeTime } = useNudgeNotifications()
  const { uploading, pickAndUpload } = useAvatarUpload()
  const [shareUsage, setShareUsage] = useAnalyticsOptIn()
  const {
    isConnected: googleConnected,
    isLoading: googleLoading,
    connect: connectGoogle,
    disconnect: disconnectGoogle,
  } = useGoogleCalendarAuth()

  const totalTasks = tasks?.length ?? 0
  const completedTasks = tasks?.filter(t => t.completed).length ?? 0
  const pendingTasks = totalTasks - completedTasks

  async function handleChangeAvatar() {
    try {
      await pickAndUpload()
    } catch (err) {
      showAlert('Couldn\'t update photo', err instanceof Error ? err.message : 'Please try again.')
    }
  }

  function handleDisconnectGoogle() {
    showAlert(
      'Disconnect Google Calendar',
      'Your Google events will no longer show in Nudge. You can reconnect anytime.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Disconnect', style: 'destructive', onPress: disconnectGoogle },
      ]
    )
  }

  function handleSignOut() {
    showAlert(
      'Sign out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            await signOut()
          },
        },
      ]
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
        </View>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            style={styles.avatarTouchable}
            onPress={handleChangeAvatar}
            disabled={uploading}
            activeOpacity={0.8}
          >
            <Avatar
              uri={getAvatarUrl(user)}
              label={user?.email?.[0].toUpperCase() ?? '?'}
              size={64}
            />
            {uploading && (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator color="#FFFFFF" size="small" />
              </View>
            )}
            <View style={styles.avatarEditBadge}>
              <Icon name="plus" size={12} color={colors.btnPrimaryText} strokeWidth={2.2} />
            </View>
          </TouchableOpacity>
          <Text style={styles.emailText}>{user?.email}</Text>
          <Text style={styles.memberText}>Nudge member</Text>
        </View>

        {/* Stats */}
        <View style={styles.cardShadow}>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{completedTasks}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{pendingTasks}</Text>
              <Text style={styles.statLabel}>Open</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{streak}</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>
          </View>
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Appearance</Text>
          <View style={styles.cardShadow}>
            <View style={styles.sectionCard}>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Dark mode</Text>
                <Switch
                  value={isDark}
                  onValueChange={toggle}
                  trackColor={{ false: colors.border, true: colors.accent }}
                  thumbColor={colors.surface}
                />
              </View>
            </View>
          </View>
        </View>

        {/* Account section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Account</Text>
          <View style={styles.cardShadow}>
            <View style={styles.sectionCard}>
              <SettingRow label="Email" value={user?.email} colors={colors} />
              <SettingRow
                label="Change password"
                onPress={() => showAlert('Coming soon', 'This feature is on the roadmap!')}
                colors={colors}
              />
            </View>
          </View>
        </View>

        {/* Notifications section — native only */}
        {supportsNotifications && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Notifications</Text>
            <View style={styles.cardShadow}>
              <View style={styles.sectionCard}>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Daily nudge reminder</Text>
                  <Switch
                    value={prefs.enabled}
                    disabled={notifLoading}
                    onValueChange={async (val) => {
                      if (val) await enable(prefs.time)
                      else await disable()
                    }}
                    trackColor={{ false: colors.border, true: colors.accent }}
                    thumbColor={colors.surface}
                  />
                </View>
                {prefs.enabled && (
                  <View style={styles.timeOptions}>
                    {(Object.keys(NUDGE_TIME_LABELS) as NudgeTime[]).map((t) => (
                      <TouchableOpacity
                        key={t}
                        style={[styles.timeChip, prefs.time === t && styles.timeChipActive]}
                        onPress={() => changeTime(t)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.timeChipText, prefs.time === t && styles.timeChipTextActive]}>
                          {NUDGE_TIME_LABELS[t]}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Privacy — only when anonymous usage stats are configured */}
        {analyticsAvailable && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Privacy</Text>
            <View style={styles.cardShadow}>
              <View style={styles.sectionCard}>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Share anonymous usage stats</Text>
                  <Switch
                    value={shareUsage}
                    onValueChange={setShareUsage}
                    accessibilityLabel="Share anonymous usage stats"
                    trackColor={{ false: colors.border, true: colors.accent }}
                    thumbColor={colors.surface}
                  />
                </View>
                <Text style={styles.privacyNote}>
                  Off unless you turn it on. Helps me see which parts of Nudge get used. Only counts like
                  "a task was completed" are sent, never task names, notes or your email.
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Calendar integrations */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Calendar integrations</Text>
          <View style={styles.cardShadow}>
            <View style={styles.sectionCard}>
              {/* Google Calendar */}
              <View style={styles.row}>
                <View style={[styles.integrationIcon, { backgroundColor: '#E8F0FE' }]}>
                  <Text style={styles.integrationIconText}>G</Text>
                </View>
                <View style={styles.integrationInfo}>
                  <Text style={styles.integrationName}>Google Calendar</Text>
                  <Text style={styles.integrationStatus}>
                    {googleLoading ? 'Checking…' : googleConnected ? 'Connected' : 'Not connected'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.integrationBtn, googleConnected && styles.integrationBtnDanger]}
                  onPress={googleConnected ? handleDisconnectGoogle : connectGoogle}
                  disabled={googleLoading}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.integrationBtnText, googleConnected && styles.integrationBtnTextDanger]}>
                    {googleConnected ? 'Disconnect' : 'Connect'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Apple Calendar (iOS only) */}
              {Platform.OS === 'ios' && (
                <View style={styles.row}>
                  <View style={[styles.integrationIcon, { backgroundColor: '#FFF3E0' }]}>
                    <Icon name="calendar" size={18} color="#FF9500" strokeWidth={2} />
                  </View>
                  <View style={styles.integrationInfo}>
                    <Text style={styles.integrationName}>Apple Calendar</Text>
                    <Text style={styles.integrationStatus}>Auto-synced on iOS</Text>
                  </View>
                  <View style={styles.integrationActive}>
                    <Text style={styles.integrationActiveText}>Active</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* About section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>About</Text>
          <View style={styles.cardShadow}>
            <View style={styles.sectionCard}>
              <SettingRow label="Version" value="0.2.0" colors={colors} />
              <SettingRow
                label="Roadmap"
                onPress={() => showAlert('Coming soon', 'Public roadmap coming soon!')}
                colors={colors}
              />
              <SettingRow
                label="Send feedback"
                onPress={() => setFeedbackOpen(true)}
                colors={colors}
              />
            </View>
          </View>
        </View>

        {/* Sign out */}
        <View style={styles.section}>
          <View style={styles.cardShadow}>
            <View style={styles.sectionCard}>
              <SettingRow label="Sign out" onPress={handleSignOut} destructive colors={colors} />
              <SettingRow label="Delete account" onPress={() => setDeleteOpen(true)} destructive colors={colors} />
            </View>
          </View>
        </View>

        <Text style={styles.footer}>Made with care · Nudge v0.2</Text>

      </ScrollView>

      <FeedbackSheet visible={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <DeleteAccountSheet
        visible={deleteOpen}
        email={user?.email}
        onClose={() => setDeleteOpen(false)}
        onConfirm={deleteAccount}
      />
    </SafeAreaView>
  )
}

function createStyles(c: Colors) {
  return StyleSheet.create({
    privacyNote: {
      fontSize: 12,
      lineHeight: 17,
      color: c.textSecondary,
      paddingHorizontal: space.lg,
      paddingTop: space.sm,
      paddingBottom: space.md,
    },
    safe: {
      flex: 1,
      backgroundColor: c.bg,
    },
    content: {
      paddingHorizontal: space.xxl,
      paddingBottom: 60,
    },
    header: {
      marginTop: space.xxxl,
      marginBottom: space.xxl,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: c.text,
      letterSpacing: -0.5,
      fontFamily: displayFont.bold,
    },
    avatarSection: {
      alignItems: 'center',
      marginBottom: space.xxl,
    },
    avatarTouchable: {
      marginBottom: space.md,
    },
    avatarOverlay: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: 32,
      backgroundColor: 'rgba(0,0,0,0.4)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarEditBadge: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: c.btnPrimary,
      borderWidth: 2,
      borderColor: c.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emailText: {
      fontSize: 15,
      fontWeight: '500',
      color: c.text,
      marginBottom: space.xs,
    },
    memberText: {
      fontSize: 13,
      color: c.textMuted,
      fontWeight: '300',
    },
    // Shadow lives on a wrapper View, not the card itself: the card needs
    // overflow:'hidden' to clip its rows to the rounded corners, and on iOS
    // that clips the shadow too since both share the layer's masksToBounds.
    cardShadow: {
      ...shadow.sm,
    },
    statsRow: {
      flexDirection: 'row',
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: space.xxl,
      overflow: 'hidden',
    },
    statCard: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: space.lg,
    },
    statDivider: {
      width: 1,
      backgroundColor: c.border,
      marginVertical: space.md,
    },
    statNumber: {
      fontSize: 24,
      fontWeight: '700',
      color: c.text,
      letterSpacing: -0.5,
    },
    statLabel: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
      fontWeight: '400',
    },
    section: {
      marginBottom: space.xl,
    },
    sectionLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: c.textMuted,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      marginBottom: space.sm,
      marginLeft: space.xs,
    },
    sectionCard: {
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: space.md,
      paddingHorizontal: space.lg,
      borderBottomWidth: 1,
      borderBottomColor: c.borderLight,
    },
    rowLabel: {
      fontSize: 15,
      color: c.text,
      flex: 1,
    },
    rowLabelDestructive: {
      color: c.danger,
    },
    rowValue: {
      fontSize: 14,
      color: c.textMuted,
      marginRight: space.sm,
    },
    footer: {
      textAlign: 'center',
      fontSize: 12,
      color: c.textFaint,
      marginTop: space.md,
    },
    timeOptions: {
      paddingHorizontal: space.lg,
      paddingBottom: space.md,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    timeChip: {
      paddingVertical: space.sm,
      paddingHorizontal: space.md,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surfaceMuted,
    },
    timeChipActive: {
      borderColor: c.accentBorder,
      backgroundColor: c.accentBg,
    },
    timeChipText: {
      fontSize: 13,
      color: c.textMuted,
    },
    timeChipTextActive: {
      color: c.accentText,
      fontWeight: '500',
    },
    integrationIcon: {
      width: 36,
      height: 36,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: space.md,
    },
    integrationIconText: {
      fontSize: 16,
      fontWeight: '700',
      color: '#4285F4',
    },
    integrationInfo: {
      flex: 1,
    },
    integrationName: {
      fontSize: 15,
      color: c.text,
    },
    integrationStatus: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 1,
    },
    integrationBtn: {
      paddingVertical: space.sm,
      paddingHorizontal: space.md,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: c.border,
    },
    integrationBtnDanger: {
      borderColor: c.dangerBg,
    },
    integrationBtnText: {
      fontSize: 13,
      color: c.text,
      fontWeight: '500',
    },
    integrationBtnTextDanger: {
      color: c.danger,
    },
    integrationActive: {
      paddingVertical: space.sm,
      paddingHorizontal: space.md,
      borderRadius: radius.pill,
      backgroundColor: c.accentBg,
    },
    integrationActiveText: {
      fontSize: 13,
      color: c.accentText,
      fontWeight: '500',
    },
  })
}
