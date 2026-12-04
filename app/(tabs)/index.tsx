import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  View,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  Animated,
} from 'react-native'
import { router } from 'expo-router'
import { AppText as Text } from '../../components/AppText'
import { Icon } from '../../components/Icon'
import {
  useTodayTasks,
  useTodayCompletions,
  useCompleteRecurring,
  useUncompleteRecurring,
  useScheduleForToday,
  usePendingTodayTasks,
} from '../../hooks/useToday'
import { useCompleteTask, useUncompleteTask, useUpdateTask } from '../../hooks/useTasks'
import { useStreak, useRecentCompletions } from '../../hooks/useStreak'
import { HabitRiskBadge } from '../../components/HabitRiskBadge'
import { getSlippingHabits, getStreakSaver } from '../../lib/habits'
import { toDateStr } from '../../lib/dueDate'
import { useLayout } from '../../hooks/useLayout'
import { useTheme } from '../../lib/ThemeContext'
import { TagPicker } from '../../components/TagPicker'
import { KanbanBoard } from '../../components/KanbanBoard'
import { AddTaskSheet } from '../../components/Addtasksheet'
import { TaskDetailSheet } from '../../components/TaskDetailSheet'
import { SwipeableRow } from '../../components/SwipeableRow'
import { QuickAddRow } from '../../components/QuickAddRow'
import { ProgressRing } from '../../components/ProgressRing'
import { DueBadge } from '../../components/DueBadge'
import { ChecklistBadge } from '../../components/ChecklistBadge'
import { useUndoDelete } from '../../lib/UndoDeleteContext'
import { UndoToast } from '../../components/UndoToast'
import { SuggestionsCard } from '../../components/SuggestionsCard'
import { useSuggestions } from '../../hooks/useSuggestions'
import { useEntranceAnimation, useCheckboxAnimation, triggerHaptic } from '../../hooks/useAnimation'
import type { Colors } from '../../lib/theme'
import { space, radius } from '../../lib/theme'
import { displayFont } from '../../lib/fonts'
import type { Task } from '../../types'
import { maybeAskForReview, markFirstSeen } from '../../lib/reviewPrompt'
import { track, trackDailyOpen } from '../../lib/analytics'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function formatDate() {
  return new Date().toLocaleDateString('en-SE', {
    weekday: 'long', month: 'long', day: 'numeric',
  })
}

/** "You usually finish about 3 tasks on Saturdays" (+ a gentle note if today's plan is bigger). */
function paceMessage(typical: number, weekdays: string, planned: number) {
  const usual = `You usually finish about ${typical} task${typical === 1 ? '' : 's'} on ${weekdays}`
  return planned > typical ? `${usual}, and you've planned ${planned}.` : `${usual}.`
}

function getNudgeMessage(total: number, completed: number) {
  if (total === 0) return "Nothing on the board yet. Add something to get started."
  if (completed === 0) return `${total} thing${total > 1 ? 's' : ''} for today. No rush.`
  if (completed === total) return "Everything done! Enjoy the rest of your day 🌿"
  return `${completed} done, ${total - completed} to go. You've got this.`
}

function TaskItem({
  task,
  completedToday,
  onComplete,
  onUncomplete,
  onDelete,
  onMoveToBacklog,
  onUpdateTag,
  onOpenDetail,
  riskLabel,
  colors,
  index = 0,
}: {
  task: Task
  completedToday: boolean
  onComplete: (id: string) => void
  onUncomplete: (id: string) => void
  onDelete: (task: Task) => void
  onMoveToBacklog: (task: Task) => void
  onUpdateTag: (id: string, tag?: string) => void
  onOpenDetail: (task: Task) => void
  /** "Habits at risk" note, e.g. "Missed 2 of the last 3 days". */
  riskLabel?: string
  colors: Colors
  index?: number
}) {
  const isDone = task.recurring ? completedToday : task.completed
  const styles = useMemo(() => createStyles(colors), [colors])
  const { opacity, translateY } = useEntranceAnimation(Math.min(index * 40, 200))
  const { scale: checkboxScale, ringScale, ringOpacity, triggerComplete, triggerUncomplete } = useCheckboxAnimation()

  function handleToggle() {
    if (isDone) {
      triggerUncomplete()
      triggerHaptic('light')
      onUncomplete(task.id)
    } else {
      triggerComplete()
      triggerHaptic('medium')
      onComplete(task.id)
    }
  }

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      <SwipeableRow
        onDelete={() => onDelete(task)}
        // Recurring tasks live on the board every day, so they have no backlog.
        onSwipeRight={task.recurring ? undefined : () => onMoveToBacklog(task)}
      >
        <View style={styles.taskRow}>
          <TouchableOpacity
            style={styles.checkboxWrap}
            onPress={handleToggle}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            {/* Ripple ring — only visible during completion burst */}
            <Animated.View
              style={[styles.checkboxRing, { transform: [{ scale: ringScale }], opacity: ringOpacity }]}
            />
            <Animated.View style={{ transform: [{ scale: checkboxScale }] }}>
              <View style={[styles.checkbox, isDone && styles.checkboxDone]}>
                {isDone && <View style={styles.checkmark} />}
              </View>
            </Animated.View>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.taskContent}
            onPress={() => onOpenDetail(task)}
            activeOpacity={0.6}
          >
            <Text style={[styles.taskTitle, isDone && styles.taskTitleDone]}>
              {task.title}
            </Text>
            {task.recurring && (
              <View style={styles.recurringBadge}>
                <Icon name="repeat" size={11} color={colors.accent} strokeWidth={2} />
                <Text style={styles.recurringBadgeText}>daily</Text>
              </View>
            )}
            {riskLabel && !isDone && <HabitRiskBadge label={riskLabel} />}
            {!task.recurring && (task.due_date || (task.checklist?.length ?? 0) > 0) && (
              <View style={styles.metaRow}>
                <DueBadge task={task} done={isDone} />
                <ChecklistBadge task={task} />
              </View>
            )}
          </TouchableOpacity>
          <TagPicker value={task.tag} onChange={tag => onUpdateTag(task.id, tag)} />
        </View>
      </SwipeableRow>
    </Animated.View>
  )
}

export default function TodayScreen() {
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetTitle, setSheetTitle] = useState('')
  const [quickTitle, setQuickTitle] = useState('')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const { isDesktop } = useLayout()
  const { colors } = useTheme()
  const styles = useMemo(() => createStyles(colors), [colors])

  const { data: serverTasks, isLoading } = useTodayTasks()
  const pendingAdds = usePendingTodayTasks()
  const { requestDelete, hiddenTaskIds } = useUndoDelete()

  // Swipe right → back to the backlog (clears the board day and due date).
  // The row hides immediately; the write runs in the background, with an
  // undo toast that puts the board day and due date back.
  const [backlogHiddenIds, setBacklogHiddenIds] = useState<ReadonlySet<string>>(() => new Set())
  const [backlogUndo, setBacklogUndo] = useState<Task | null>(null)
  const backlogTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Smart suggestions: overdue / left-over / due-soon backlog tasks.
  const boardIds = useMemo(() => new Set(serverTasks?.map(t => t.id) ?? []), [serverTasks])
  const suggestionExcludes = useMemo(
    () => new Set([...hiddenTaskIds, ...backlogHiddenIds]),
    [hiddenTaskIds, backlogHiddenIds]
  )
  const {
    suggestions,
    justScheduled,
    add: addSuggestion,
    addAll: addAllSuggestions,
    dismiss: dismissSuggestion,
    pace,
    room,
  } = useSuggestions(boardIds, suggestionExcludes)

  // Show just-added tasks immediately, before the server confirms them
  const tasks = useMemo(() => {
    const unsaved = [...pendingAdds, ...justScheduled].filter(t => !hiddenTaskIds.has(t.id))
    const all = unsaved.length === 0 ? serverTasks : (() => {
      const serverIds = new Set(serverTasks?.map(t => t.id))
      return [...(serverTasks ?? []), ...unsaved.filter(t => !serverIds.has(t.id))]
    })()
    return backlogHiddenIds.size ? all?.filter(t => !backlogHiddenIds.has(t.id)) : all
  }, [serverTasks, pendingAdds, justScheduled, hiddenTaskIds, backlogHiddenIds])
  const { data: completions } = useTodayCompletions()
  const { streak } = useStreak()
  const { data: recentCompletions } = useRecentCompletions()

  const completeRecurring = useCompleteRecurring()
  const uncompleteRecurring = useUncompleteRecurring()
  const completeTask = useCompleteTask()
  const uncompleteTask = useUncompleteTask()
  const updateTask = useUpdateTask()

  function setBacklogHidden(id: string, hidden: boolean) {
    setBacklogHiddenIds(prev => {
      const next = new Set(prev)
      if (hidden) next.add(id); else next.delete(id)
      return next
    })
  }

  function moveToBacklog(task: Task) {
    if (task.recurring) return
    setBacklogHidden(task.id, true)
    // tag is always written by updateTask, so pass the current one through.
    updateTask.mutate(
      { id: task.id, tag: task.tag, scheduled_date: null, due_date: null },
      { onError: () => setBacklogHidden(task.id, false) }
    )
    if (backlogTimer.current) clearTimeout(backlogTimer.current)
    setBacklogUndo(task)
    backlogTimer.current = setTimeout(() => setBacklogUndo(null), 4000)
  }

  function undoMoveToBacklog() {
    const task = backlogUndo
    if (!task) return
    if (backlogTimer.current) clearTimeout(backlogTimer.current)
    setBacklogUndo(null)
    updateTask.mutate({
      id: task.id,
      tag: task.tag,
      scheduled_date: task.scheduled_date ?? null,
      due_date: task.due_date ?? null,
    })
    setBacklogHidden(task.id, false)
  }

  // Once the server list no longer has a moved task, stop tracking it.
  useEffect(() => {
    if (!backlogHiddenIds.size || !serverTasks) return
    const onServer = new Set(serverTasks.map(t => t.id))
    const stale = [...backlogHiddenIds].filter(id => !onServer.has(id) && id !== backlogUndo?.id)
    if (stale.length) setBacklogHiddenIds(prev => new Set([...prev].filter(id => !stale.includes(id))))
  }, [serverTasks, backlogHiddenIds, backlogUndo])

  useEffect(() => () => { if (backlogTimer.current) clearTimeout(backlogTimer.current) }, [])

  const completedTodayIds = new Set(completions?.map(c => c.task_id) ?? [])
  const todayTaskIds = tasks?.map(t => t.id) ?? []

  const total = tasks?.length ?? 0
  const completed = tasks?.filter(t =>
    t.recurring ? completedTodayIds.has(t.id) : t.completed
  ).length ?? 0

  const pending = tasks?.filter(t =>
    t.recurring ? !completedTodayIds.has(t.id) : !t.completed
  ) ?? []

  const done = tasks?.filter(t =>
    t.recurring ? completedTodayIds.has(t.id) : t.completed
  ) ?? []

  // A finished day is the good moment: count it (if analytics is on) and,
  // now and then, ask for a store rating. Only on the transition while the
  // app is open, not when opening the app to an already-finished day.
  const allDone = total > 0 && completed === total
  const prevAllDone = useRef<boolean | null>(null)
  useEffect(() => {
    if (!tasks || !completions) return
    if (prevAllDone.current === false && allDone) {
      track({ name: 'day_completed', props: { tasks: total } })
      maybeAskForReview(total)
    }
    prevAllDone.current = allDone
  }, [allDone, total, tasks, completions])

  useEffect(() => {
    markFirstSeen()
    trackDailyOpen()
  }, [])

  // Habits at risk: slipping habits (missed 2 of the last 3 days) still open
  // today, and in the evening a nudge when 1–2 habits stand between you and
  // keeping your streak.
  const riskLabels = useMemo(() => {
    const habits = (tasks ?? []).filter(t => t.recurring && !completedTodayIds.has(t.id))
    const slips = getSlippingHabits(habits, recentCompletions, toDateStr(new Date()))
    return new Map([...slips].map(([id, slip]) => [id, slip.label]))
  }, [tasks, recentCompletions, completedTodayIds])
  const streakSaver = getStreakSaver({
    habitsLeftToday: (tasks ?? []).filter(t => t.recurring && !completedTodayIds.has(t.id)).length,
    streak,
    hour: new Date().getHours(),
  })

  function handleComplete(task: Task) {
    track({ name: 'task_completed', props: { habit: task.recurring } })
    if (task.recurring) {
      completeRecurring.mutate(task.id)
    } else {
      completeTask.mutate(task.id)
    }
  }

  function handleUncomplete(task: Task) {
    if (task.recurring) {
      uncompleteRecurring.mutate(task.id)
    } else {
      uncompleteTask.mutate(task.id)
    }
  }

  const augmentedTasks = tasks?.map(t => ({
    ...t,
    completed: t.recurring ? completedTodayIds.has(t.id) : t.completed,
  })) ?? []

  const header = (
    <View style={[styles.headerWrap, isDesktop && styles.headerWrapDesktop]}>
      <View style={styles.header}>
        <Text style={styles.greeting}>{getGreeting()}</Text>
        <Text style={styles.date}>{formatDate()}</Text>
      </View>
      <View style={styles.nudgeBanner}>
        <ProgressRing completed={completed} total={total} />
        <View style={styles.nudgeBody}>
          <Text style={styles.nudgeText}>{getNudgeMessage(total, completed)}</Text>
          {pace && (
            <Text style={styles.paceText}>
              {paceMessage(pace.typical, pace.weekdayLabel, tasks?.filter(t => !t.recurring).length ?? 0)}
            </Text>
          )}
          {streakSaver && (
            <View style={styles.saverRow} accessibilityRole="text">
              <Icon name="streak" size={13} color={colors.warning} strokeWidth={2} />
              <Text style={styles.saverText}>{streakSaver}</Text>
            </View>
          )}
          <View style={styles.bannerFooter}>
            {/* The streak reminder above already names the streak, so don't repeat it. */}
            {streak > 0 && !streakSaver && (
              <View style={styles.streakRow}>
                <Icon name="streak" size={13} color={colors.accent} strokeWidth={2} />
                <Text style={styles.streakText}>{streak}{'\u2011'}day streak</Text>
              </View>
            )}
            {pending.length > 0 && (
              <TouchableOpacity
                style={styles.weekLink}
                onPress={() => router.push('/focus')}
                accessibilityRole="link"
                accessibilityLabel="Start focus mode"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.weekLinkText}>Focus</Text>
                <Icon name="chevron" size={12} color={colors.accentText} strokeWidth={2.2} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.weekLink}
              onPress={() => router.push('/week')}
              accessibilityRole="link"
              accessibilityLabel="See this week's overview"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.weekLinkText}>This week</Text>
              <Icon name="chevron" size={12} color={colors.accentText} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <QuickAddRow
        title={quickTitle}
        onChangeTitle={setQuickTitle}
        onOpenSheet={() => { setSheetTitle(quickTitle.trim()); setSheetOpen(true) }}
      />
      <SuggestionsCard
        suggestions={suggestions}
        onAdd={addSuggestion}
        onAddAll={addAllSuggestions}
        onDismiss={dismissSuggestion}
        room={room}
      />
    </View>
  )

  return (
    <SafeAreaView style={styles.safe}>
      {isDesktop ? (
        <View style={styles.desktopWrap}>
          {header}
          {isLoading
            ? <Text style={styles.emptyText}>Loading...</Text>
            : augmentedTasks.length > 0
              ? <KanbanBoard
                  tasks={augmentedTasks}
                  onComplete={id => handleComplete(tasks?.find(t => t.id === id)!)}
                  onUncomplete={id => handleUncomplete(tasks?.find(t => t.id === id)!)}
                  onDelete={id => { const t = tasks?.find(x => x.id === id); if (t) requestDelete(t) }}
                  onUpdateTag={(id, tag) => updateTask.mutate({ id, tag })}
                  onOpenDetail={t => setSelectedTaskId(t.id)}
                  riskLabels={riskLabels}
                />
              : <Text style={styles.emptyText}>Nothing on the board yet — add something above.</Text>
          }
        </View>
      ) : (
        <FlatList
          data={pending}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.content}
          // First tap on a task / the "more" button works while typing a quick-add
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            <View>
              {header}
              {pending.length > 0 && <Text style={styles.sectionLabel}>To do</Text>}
              {isLoading && <Text style={styles.emptyText}>Loading...</Text>}
            </View>
          }
          renderItem={({ item, index }) => (
            <TaskItem
              task={item}
              completedToday={completedTodayIds.has(item.id)}
              onComplete={() => handleComplete(item)}
              onUncomplete={() => handleUncomplete(item)}
              onDelete={requestDelete}
              onMoveToBacklog={moveToBacklog}
              onUpdateTag={(id, tag) => updateTask.mutate({ id, tag })}
              onOpenDetail={t => setSelectedTaskId(t.id)}
              riskLabel={riskLabels.get(item.id)}
              colors={colors}
              index={index}
            />
          )}
          ListFooterComponent={
            done.length > 0 ? (
              <View>
                <Text style={styles.sectionLabel}>Done</Text>
                {done.map((task, i) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    completedToday={completedTodayIds.has(task.id)}
                    onComplete={() => handleComplete(task)}
                    onUncomplete={() => handleUncomplete(task)}
                    onDelete={requestDelete}
                    onMoveToBacklog={moveToBacklog}
                    onUpdateTag={(id, tag) => updateTask.mutate({ id, tag })}
                    onOpenDetail={t => setSelectedTaskId(t.id)}
                    colors={colors}
                    index={i}
                  />
                ))}
              </View>
            ) : null
          }
          ListEmptyComponent={
            // The list's data is only the pending tasks, so it's "empty" once
            // everything is ticked off. Done tasks still render in the footer,
            // so only show the empty message when there are no tasks at all.
            !isLoading && done.length === 0 ? (
              <Text style={styles.emptyText}>Nothing here yet — add something above.</Text>
            ) : null
          }
        />
      )}

      <AddTaskSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        todayTaskIds={todayTaskIds}
        initialTitle={sheetTitle}
        onAdded={() => setQuickTitle('')}
      />

      <UndoToast
        visible={!!backlogUndo}
        message={backlogUndo ? `Moved "${backlogUndo.title}" to backlog` : ''}
        onUndo={undoMoveToBacklog}
      />

      <TaskDetailSheet
        task={tasks?.find(t => t.id === selectedTaskId) ?? null}
        completedToday={selectedTaskId ? completedTodayIds.has(selectedTaskId) : false}
        onClose={() => setSelectedTaskId(null)}
      />
    </SafeAreaView>
  )
}

function createStyles(c: Colors) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    desktopWrap: { flex: 1 },
    content: { paddingHorizontal: space.xxl, paddingBottom: 40 },
    headerWrap: { paddingHorizontal: space.xxl },
    headerWrapDesktop: { paddingVertical: space.sm },
    header: { marginTop: space.xxxl, marginBottom: space.xl },
    greeting: {
      fontSize: 28, fontWeight: '700', color: c.text,
      letterSpacing: -0.5,
      fontFamily: displayFont.bold,
    },
    date: { fontSize: 14, color: c.textMuted, marginTop: space.xs, fontWeight: '300' },
    nudgeBanner: {
      backgroundColor: c.accentBg, borderRadius: radius.md,
      padding: space.md, marginBottom: space.xl,
      flexDirection: 'row', alignItems: 'center', gap: space.lg,
    },
    nudgeBody: { flex: 1, gap: space.xs },
    nudgeText: { fontSize: 14, color: c.accentText, fontWeight: '400', lineHeight: 20 },
    streakRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
    paceText: { fontSize: 12, color: c.accentText, lineHeight: 17, opacity: 0.85 },
    saverRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xs },
    saverText: { fontSize: 12, fontWeight: '600', color: c.warning, lineHeight: 17, flexShrink: 1 },
    bannerFooter: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' },
    weekLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    weekLinkText: { fontSize: 12, color: c.accentText, fontWeight: '600', textDecorationLine: 'underline' },
    streakText: { fontSize: 12, color: c.accent, fontWeight: '600' },
    sectionLabel: {
      fontSize: 11, fontWeight: '600', color: c.textMuted,
      letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: space.sm,
    },
    taskRow: {
      flexDirection: 'row', alignItems: 'center',
      paddingVertical: space.md, borderBottomWidth: 1,
      borderBottomColor: c.borderLight, gap: space.md,
    },
    checkboxWrap: {
      width: 22, height: 22,
      alignItems: 'center', justifyContent: 'center',
    },
    checkboxRing: {
      position: 'absolute',
      width: 22, height: 22, borderRadius: 11,
      borderWidth: 2, borderColor: c.accent,
    },
    checkbox: {
      width: 22, height: 22, borderRadius: 11,
      borderWidth: 1.5, borderColor: c.textFaint,
      alignItems: 'center', justifyContent: 'center',
    },
    checkboxDone: { backgroundColor: c.accent, borderColor: c.accent },
    checkmark: {
      width: 6, height: 10, borderRightWidth: 2,
      borderBottomWidth: 2, borderColor: '#FFFFFF',
      transform: [{ rotate: '40deg' }, { translateY: -1 }],
    },
    taskContent: { flex: 1, gap: space.xs },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' },
    taskTitle: { fontSize: 15, color: c.text, lineHeight: 22 },
    taskTitleDone: { color: c.textMuted, textDecorationLine: 'line-through' },
    recurringBadge: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
    recurringBadgeText: { fontSize: 11, color: c.accent, fontWeight: '500' },
    emptyText: { fontSize: 14, color: c.textMuted, textAlign: 'center', marginTop: 40 },
  })
}
