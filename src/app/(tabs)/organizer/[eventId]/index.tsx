import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Share, StyleSheet, Text, View } from 'react-native';

import { platform } from '@/api/platform';
import { Badge, ConfirmAction, ErrorBox, H1, H2, LinkRow, Muted, Notice, Row, Screen, Stat, StatGrid } from '@/components/kit';
import { Button, Card } from '@/components/ui';
import { EventForm } from '@/features/organizer/EventForm';
import { EVENT_SECTIONS, useManagedEvent } from '@/features/organizer/managedEvent';
import { useI18n } from '@/i18n';
import { PHASE_TONE } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

// Web EventManageLayout header + OverviewTab. On a phone the web tab bar
// becomes a list of section rows under the header.
export default function EventOverviewScreen() {
  const { t, dateTime } = useI18n();
  const { event, setEvent, reload } = useManagedEvent();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const editable = event.status !== 'cancelled' && event.phase !== 'completed';
  // Unlisted and private events are reachable only with their access key.
  const shareUrl = event.visibility === 'public' ? event.url : `${event.url}?key=${event.access_key}`;
  const capacity = event.capacity ?? event.ticket_types.reduce((n, tt) => n + tt.quantity, 0);

  // The web's file input (JPEG, PNG or WebP). "Compatible" makes iOS hand over
  // JPEG instead of HEIC, which the backend would reject.
  const pickCover = () =>
    run(async () => {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
      if (res.canceled) return;
      const asset = res.assets[0];
      const type = asset.mimeType ?? 'image/jpeg';
      setEvent(
        await platform.uploadCover(event.id, {
          uri: asset.uri,
          name: asset.fileName ?? `cover.${type.split('/')[1] ?? 'jpg'}`,
          type,
        }),
      );
    });

  return (
    <Screen refreshing={false} onRefresh={reload}>
      <View style={{ gap: space.sm }}>
        <H1>{event.title}</H1>
        <Row style={{ flexWrap: 'wrap' }}>
          <Badge tone={PHASE_TONE[event.phase]}>{t(`phase.${event.phase}`)}</Badge>
          {event.visibility !== 'public' && <Badge>{t(`visibility.${event.visibility}`)}</Badge>}
          {event.is_suspended && <Badge tone="danger">{t('org.suspended')}</Badge>}
        </Row>
        <Muted>
          {dateTime(event.starts_at, event.timezone)} · {event.venue_name}, {event.venue_city}
        </Muted>
      </View>

      <View style={{ gap: space.sm }}>
        {EVENT_SECTIONS.map((s) => (
          <LinkRow
            key={s}
            href={{ pathname: `/organizer/[eventId]/${s}` as const, params: { eventId: event.id } }}
            style={styles.sectionRow}
          >
            <Text style={styles.sectionText}>{t(`org.tab.${s}`)}</Text>
            <Text style={styles.chevron}>›</Text>
          </LinkRow>
        ))}
      </View>

      {event.is_suspended && <Notice tone="warning">{t('org.suspendedBody', { reason: event.suspended_reason ?? '' })}</Notice>}
      {event.status === 'cancelled' && (
        <Notice tone="warning">{t('org.cancelledBody', { reason: event.cancel_reason ?? '' })}</Notice>
      )}

      <StatGrid>
        <Stat label={t('org.registered')} value={event.registered} />
        <Stat label={t('org.checkedIn')} value={event.checked_in} />
        <Stat label={t('org.capacity')} value={capacity || '—'} />
        <Stat label={t('org.ticketTypes')} value={event.ticket_types.length} />
      </StatGrid>

      {error !== null && <ErrorBox error={error} />}

      <Card style={styles.card}>
        <H2>{t('org.actions')}</H2>
        {event.status === 'draft' && (
          <Button
            title={t('org.publish')}
            disabled={busy}
            onPress={() => run(async () => setEvent(await platform.publishEvent(event.id)))}
          />
        )}
        {event.status === 'published' && event.phase === 'upcoming' && (
          <Button
            title={t('org.unpublish')}
            variant="secondary"
            disabled={busy}
            onPress={() => run(async () => setEvent(await platform.unpublishEvent(event.id)))}
          />
        )}
        <Button
          title={t('org.duplicate')}
          variant="secondary"
          disabled={busy}
          onPress={() =>
            run(async () => {
              const copy = await platform.duplicateEvent(event.id);
              router.push({ pathname: '/organizer/[eventId]', params: { eventId: copy.id } });
            })
          }
        />
        {event.status !== 'cancelled' && event.phase !== 'completed' && (
          <ConfirmAction
            label={t('org.cancelEvent')}
            title={t('org.cancelEventTitle')}
            description={t('org.cancelEventBody')}
            reasonLabel={t('org.reason')}
            onConfirm={async (reason) => setEvent(await platform.cancelEvent(event.id, reason))}
          />
        )}
        {event.status === 'draft' && <Muted>{t('org.publishHint')}</Muted>}

        {event.status === 'published' && (
          <View style={{ gap: space.xs }}>
            <Muted>{t('org.shareLink')}</Muted>
            <Text selectable style={styles.url}>
              {shareUrl}
            </Text>
            <Button
              title={t('common.share')}
              variant="secondary"
              onPress={() => {
                Share.share({ message: shareUrl }).catch(() => {});
              }}
            />
          </View>
        )}
      </Card>

      <Card style={styles.card}>
        <H2>{t('org.cover')}</H2>
        {event.cover_image_url && (
          <Image
            source={{ uri: event.cover_image_url }}
            style={styles.cover}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        )}
        {editable && (
          <View style={{ gap: space.xs }}>
            <Muted>{t('org.coverHint')}</Muted>
            <Button title={t('common.pick')} variant="secondary" disabled={busy} onPress={pickCover} />
          </View>
        )}
      </Card>

      {editable && (
        <Card style={styles.card}>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2>{t('org.details')}</H2>
            <Button
              title={editing ? t('common.cancel') : t('common.edit')}
              variant="secondary"
              style={styles.smallButton}
              onPress={() => setEditing(!editing)}
            />
          </Row>
          {editing && (
            <EventForm
              initial={event}
              submitLabel={t('common.save')}
              onSubmit={async (body) => {
                setEvent(await platform.updateEvent(event.id, body));
                setEditing(false);
              }}
            />
          )}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 },
  sectionText: { fontSize: 16, fontWeight: '600', color: colors.text },
  chevron: { fontSize: 22, color: colors.textMuted },
  url: {
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
  },
  cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md, backgroundColor: colors.bg },
  smallButton: { minHeight: 44, paddingHorizontal: space.md },
});
