import { useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import { platform, type Campaign } from '@/api/platform';
import { Badge, ErrorBox, kitStyles } from '@/components/kit';
import { Button } from '@/components/ui';
import { useManagedEvent } from '@/features/organizer/managedEvent';
import { useI18n } from '@/i18n';
import { colors, radius, space } from '@/theme';
import { SvgImage } from '@/components/SvgImage';

import { useSectionStrings } from './strings';

const QR = 144;

// One promo campaign with its QR code, link and exact results (SRS 4.14).
export function CampaignCard({ campaign: c, onChange }: { campaign: Campaign; onChange: (c: Campaign) => void }) {
  const { t, money, dateTime } = useI18n();
  const s = useSectionStrings();
  const { event } = useManagedEvent();
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState<'png' | 'toggle' | null>(null);

  // The QR endpoints need the organizer's token, so the markup is fetched here.
  useEffect(() => {
    let cancelled = false;
    platform.campaignQrSvg(event.id, c.id).then(
      (svg) => {
        if (!cancelled) setQr(svg);
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [event.id, c.id]);

  const run = async (kind: 'png' | 'toggle', fn: () => Promise<void>) => {
    setError(null);
    setBusy(kind);
    try {
      await fn();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  };

  const discount = c.discount_type === 'percent' ? `${c.discount_value}%` : money(c.discount_value);
  const st = c.stats;
  const stats = [
    ['org.promo.redemptions', st.redemptions],
    ['org.tab.orders', st.orders],
    ['org.tt.sold', st.tickets_sold],
    ['org.revenue.gross', money(st.gross_revenue)],
    ['event.discount', money(st.discount_amount)],
    ['org.revenue.net', money(st.net_revenue)],
  ] as const;

  return (
    <View style={[kitStyles.card, styles.card]}>
      <View style={styles.titleRow}>
        <Text style={styles.name}>{c.name}</Text>
        <Text style={styles.code} selectable>
          {c.code}
        </Text>
        <Badge tone={c.is_active ? 'success' : 'neutral'}>
          {c.is_active ? t('org.promo.active') : t('org.promo.inactive')}
        </Badge>
      </View>
      <Text style={styles.meta}>
        {t('event.discount')}: {discount}
        {c.max_redemptions !== null && ` · ${t('org.promo.limit')}: ${c.max_redemptions}`}
        {c.valid_until && ` · ${t('org.promo.until')} ${dateTime(c.valid_until, event.timezone)}`}
      </Text>

      <View style={styles.qrBox} accessibilityRole="image" accessibilityLabel={`QR ${c.code}`}>
        {qr ? <SvgImage xml={qr} size={QR} /> : <View style={styles.qrPlaceholder} />}
      </View>

      <Text style={styles.link} selectable numberOfLines={2}>
        {c.link}
      </Text>
      <View style={styles.actions}>
        <Button
          title={s.share}
          variant="secondary"
          style={styles.action}
          onPress={() => {
            // The web copies the link to the clipboard; the app opens the share sheet.
            setError(null);
            Share.share({ message: c.link }).catch(setError);
          }}
        />
        <Button
          title="⬇ PNG"
          variant="secondary"
          style={styles.action}
          loading={busy === 'png'}
          onPress={() => run('png', async () => void (await platform.shareCampaignQrPng(event.id, c.id, c.code)))}
        />
      </View>
      <Button
        title={c.is_active ? t('org.promo.disable') : t('org.promo.enable')}
        variant="secondary"
        style={styles.toggle}
        loading={busy === 'toggle'}
        onPress={() =>
          run('toggle', async () => onChange(await platform.updateCampaign(event.id, c.id, { is_active: !c.is_active })))
        }
      />
      {error !== null && <ErrorBox error={error} />}

      {/* Exact results from BiletFlow orders (SRS 4.14). */}
      <View style={styles.stats}>
        {stats.map(([label, value]) => (
          <View key={label} style={styles.stat}>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{t(label)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  code: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    fontVariant: ['tabular-nums'],
  },
  meta: { fontSize: 14, color: colors.textMuted },
  qrBox: {
    alignSelf: 'center',
    padding: space.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    backgroundColor: '#FFFFFF',
  },
  qrPlaceholder: { width: QR, height: QR, backgroundColor: '#F1F5F9', borderRadius: radius.sm },
  link: {
    fontSize: 12,
    color: colors.text,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: space.sm,
  },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1, minHeight: 44 },
  toggle: { minHeight: 44 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  stat: {
    flexGrow: 1,
    flexBasis: '30%',
    backgroundColor: '#F8FAFC',
    borderRadius: radius.sm,
    padding: space.sm,
    alignItems: 'center',
  },
  statValue: { fontSize: 15, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});
