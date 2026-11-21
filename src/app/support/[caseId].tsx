import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { platform, type CaseStatus, type CaseUpdate } from '@/api/platform';
import { hasRole, useAuth } from '@/auth';
import { Badge, ErrorBox, H1, RequireAuth, Select, TextArea, toneColors } from '@/components/kit';
import { Button, Card, Loading } from '@/components/ui';
import { useLoad } from '@/hooks/useLoad';
import { useI18n } from '@/i18n';
import { CASE_STATUSES, STATUS_TONE } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

// Chat-like thread over REST: refresh while the case is open (no sockets in the MVP).
const POLL_MS = 10_000;

function Case({ caseId }: { caseId: string }) {
  const { t, dateTime } = useI18n();
  const { user } = useAuth();
  const { data: c, error, reload, setData, isRefreshing } = useLoad(() => platform.supportCase(caseId), caseId, POLL_MS);
  const [reply, setReply] = useState('');
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  // Keep the newest message in view when the thread grows (after layout).
  const scrolledFor = useRef(0);
  const count = c?.messages.length ?? 0;
  const followThread = () => {
    if (count === scrolledFor.current) return;
    scrolledFor.current = count;
    scroll.current?.scrollToEnd({ animated: true });
  };

  if (error && !c)
    return (
      <View style={styles.screen}>
        <ErrorBox error={error} onRetry={reload} />
      </View>
    );
  if (!c || !user) return <Loading />;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError(e);
    } finally {
      setBusy(false);
    }
  };

  const send = () => {
    if (!reply.trim()) return;
    run(async () => {
      await platform.sendMessage(c.id, reply.trim());
      setReply('');
      setData(await platform.supportCase(c.id));
    });
  };

  const update = (body: CaseUpdate) => run(async () => setData(await platform.updateCase(c.id, body)));
  const isRequester = c.requester.id === user.id;

  return (
    <ScrollView
      ref={scroll}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.screen}
      onContentSizeChange={followThread}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={reload} />}
    >
      <H1>{c.subject}</H1>
      <View style={styles.badges}>
        <Badge tone={STATUS_TONE[c.status]}>{t(`caseStatus.${c.status}`)}</Badge>
        {c.escalated && <Badge tone="danger">{t('support.escalated')}</Badge>}
      </View>
      <View style={styles.facts}>
        <Text style={styles.fact}>
          {t('support.category')}: {t(`caseCategory.${c.category}`)}
        </Text>
        <Text style={styles.fact}>
          {t('support.requester')}: {c.requester.full_name}
        </Text>
        {c.event_title && (
          <Text style={styles.fact}>
            {t('support.event')}: {c.event_title}
          </Text>
        )}
        {c.order_id && (
          <Text style={styles.fact}>
            {t('order.number', { id: c.order_id.slice(0, 8) })}
            {c.ticket_id && ` · ${t('ticket.id')} ${c.ticket_id.slice(0, 8)}`}
          </Text>
        )}
        <Text style={styles.fact}>
          {t('support.assignee')}: {c.assigned_to?.full_name ?? '—'}
        </Text>
      </View>

      {/* Staff controls: status, assignment and escalation (SRS 4.13). */}
      {(c.can_manage || isRequester) && (
        <Card style={styles.controls}>
          {c.can_manage && (
            <>
              <Select
                label={t('org.status')}
                value={c.status}
                disabled={busy}
                options={CASE_STATUSES.map((s) => ({ value: s, label: t(`caseStatus.${s}`) }))}
                onChange={(v) => update({ status: v as CaseStatus })}
              />
              {c.assigned_to?.id === user.id ? (
                <Button
                  title={t('support.unassign')}
                  variant="secondary"
                  disabled={busy}
                  onPress={() => update({ unassign: true })}
                />
              ) : (
                <Button
                  title={t('support.assignMe')}
                  variant="secondary"
                  disabled={busy}
                  onPress={() => update({ assigned_to_id: user.id })}
                />
              )}
            </>
          )}
          {!c.escalated && c.status !== 'resolved' && (
            <Button
              title={t('support.escalate')}
              variant="secondary"
              disabled={busy}
              onPress={() => update({ escalated: true })}
            />
          )}
          {c.escalated && hasRole(user, 'platform_admin') && (
            <Button
              title={t('support.deescalate')}
              variant="secondary"
              disabled={busy}
              onPress={() => update({ escalated: false })}
            />
          )}
        </Card>
      )}
      {actionError !== null && <ErrorBox error={actionError} />}

      <View style={styles.thread}>
        {c.messages.map((m) => {
          const mine = m.author.id === user.id;
          return (
            <View
              key={m.id}
              style={[styles.bubble, mine ? styles.mine : m.from_staff ? styles.staff : styles.other]}
            >
              <Text style={[styles.author, mine && styles.mineMeta]}>
                {m.author.full_name}
                {m.from_staff && ` · ${t('support.staff')}`} · {dateTime(m.created_at, 'Asia/Almaty')}
              </Text>
              <Text style={[styles.message, mine && styles.mineText]}>{m.body}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.compose}>
        <TextArea label={t('support.reply')} numberOfLines={3} value={reply} onChangeText={setReply} />
        <Button title={t('support.send')} disabled={busy || !reply.trim()} onPress={send} />
      </View>
    </ScrollView>
  );
}

export default function CaseScreen() {
  const { caseId = '' } = useLocalSearchParams<{ caseId: string }>();
  return (
    <RequireAuth>
      <Case caseId={caseId} />
    </RequireAuth>
  );
}

const styles = StyleSheet.create({
  screen: { padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  facts: { gap: 2 },
  fact: { fontSize: 14, color: colors.textMuted },
  controls: { gap: space.md },
  thread: { gap: space.md },
  bubble: { maxWidth: '85%', borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.md, gap: 4 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  staff: {
    alignSelf: 'flex-start',
    backgroundColor: toneColors.info.bg,
    borderWidth: 1,
    borderColor: toneColors.info.border,
  },
  other: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  author: { fontSize: 12, color: colors.textMuted },
  mineMeta: { color: 'rgba(255,255,255,0.8)' },
  message: { fontSize: 16, color: colors.text },
  mineText: { color: colors.primaryText },
  compose: { gap: space.sm },
});
