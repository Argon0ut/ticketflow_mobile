import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, ApiError, demoCodes, type ScanOutcome } from '@/api';
import { TICKET_QR_PREFIX } from '@/api/qr';
import { useAuth } from '@/auth';
import { Button, Centered } from '@/components/ui';
import { useI18n } from '@/i18n';
import { setLastResult } from '@/scan/lastResult';
import { colors, radius, space } from '@/theme';

// The camera fires many frames per second; ignore the same code briefly so one
// ticket held in front of the lens is submitted once.
const REPEAT_WINDOW_MS = 3000;

const HAPTIC: Record<ScanOutcome, Haptics.NotificationFeedbackType> = {
  admitted: Haptics.NotificationFeedbackType.Success,
  already_used: Haptics.NotificationFeedbackType.Warning,
  wrong_event: Haptics.NotificationFeedbackType.Warning,
  campaign_qr: Haptics.NotificationFeedbackType.Warning,
  cancelled: Haptics.NotificationFeedbackType.Error,
  refunded: Haptics.NotificationFeedbackType.Error,
  invalid: Haptics.NotificationFeedbackType.Error,
};

export default function ScanScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const { handleUnauthorized } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState('');
  const [showManual, setShowManual] = useState(false);
  const locked = useRef(false);
  const lastCode = useRef<{ data: string; at: number } | null>(null);

  // Re-arm the scanner when returning from the result screen.
  useFocusEffect(
    useCallback(() => {
      locked.current = false;
      setBusy(false);
    }, []),
  );

  const submit = useCallback(
    async (payload: string) => {
      if (locked.current) return;
      locked.current = true;
      setBusy(true);
      setError(null);
      try {
        const result = await api.scan(eventId, payload);
        Haptics.notificationAsync(HAPTIC[result.result]).catch(() => {});
        setLastResult(result);
        // "Scan next" returns to this screen; the next typed code starts empty.
        setManual('');
        router.push({ pathname: '/checkin/events/[eventId]/result', params: { eventId } });
      } catch (e) {
        const code = e instanceof ApiError ? e.code : 'server';
        if (code === 'unauthorized') handleUnauthorized();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setError(t(`error.${code}`));
        locked.current = false;
        setBusy(false);
      }
    },
    [eventId, handleUnauthorized, router, t],
  );

  const onBarcodeScanned = useCallback(
    ({ data }: BarcodeScanningResult) => {
      const now = Date.now();
      const prev = lastCode.current;
      if (prev && prev.data === data && now - prev.at < REPEAT_WINDOW_MS) return;
      lastCode.current = { data, at: now };
      submit(data);
    },
    [submit],
  );

  const submitManual = () => {
    const value = manual.trim();
    if (!value) return;
    // A full QR payload is verified like a scan; anything else is a lookup.
    if (value.startsWith(`${TICKET_QR_PREFIX}.`) || /^https?:\/\//i.test(value)) {
      submit(value);
    } else {
      router.push({ pathname: '/checkin/events/[eventId]/attendees', params: { eventId, q: value } });
    }
  };

  const codes = demoCodes(eventId);

  return (
    <View style={styles.root}>
      {permission?.granted ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={busy ? undefined : onBarcodeScanned}
        />
      ) : (
        <Centered>
          {permission && (
            <>
              <Text style={styles.permTitle}>{t('scan.permissionTitle')}</Text>
              <Text style={styles.permBody}>{t('scan.permissionBody')}</Text>
              {permission.canAskAgain ? (
                <Button title={t('scan.permissionGrant')} onPress={requestPermission} />
              ) : (
                <Button title={t('scan.permissionSettings')} onPress={() => Linking.openSettings()} />
              )}
            </>
          )}
        </Centered>
      )}

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.topBar}>
          <Pill label="✕" accessibilityLabel={t('common.cancel')} onPress={() => router.back()} />
          {permission?.granted && (
            <Pill label={torch ? t('scan.torchOn') : t('scan.torchOff')} onPress={() => setTorch((v) => !v)} />
          )}
        </View>

        {permission?.granted && (
          <View style={styles.frameWrap} pointerEvents="none">
            <View style={styles.frame} />
            <Text style={styles.hint}>{busy ? t('scan.checking') : t('scan.hint')}</Text>
            {busy && <ActivityIndicator color="#fff" size="large" />}
          </View>
        )}

        <View style={styles.bottom}>
          {error && (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          )}
          {showManual ? (
            <View style={styles.manualRow}>
              <TextInput
                style={styles.manualInput}
                placeholder={t('scan.manualPlaceholder')}
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={t('scan.manual')}
                autoCapitalize="characters"
                autoCorrect={false}
                value={manual}
                onChangeText={setManual}
                onSubmitEditing={submitManual}
                autoFocus
              />
              <Button title={t('scan.verify')} onPress={submitManual} loading={busy} />
            </View>
          ) : (
            <Pill label={t('scan.manual')} onPress={() => setShowManual(true)} />
          )}

          {codes.length > 0 && (
            <View style={styles.demo}>
              <Text style={styles.demoTitle}>{t('scan.demoCodes')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.demoRow}>
                {codes.map((c) => (
                  <Pill key={c.label} label={c.label} onPress={() => submit(c.payload)} small />
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

function Pill({
  label,
  onPress,
  small,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  small?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.pill, small && styles.pillSmall, pressed && { opacity: 0.7 }]}
    >
      <Text style={[styles.pillText, small && { fontSize: 13 }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', padding: space.lg },
  frameWrap: { alignItems: 'center', gap: space.lg },
  frame: { width: 260, height: 260, borderWidth: 3, borderColor: '#fff', borderRadius: radius.lg },
  hint: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  bottom: { padding: space.lg, gap: space.md, alignItems: 'center' },
  error: {
    backgroundColor: colors.danger,
    color: '#fff',
    padding: space.md,
    borderRadius: radius.md,
    overflow: 'hidden',
    textAlign: 'center',
  },
  manualRow: { flexDirection: 'row', gap: space.sm, alignSelf: 'stretch' },
  manualInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    minHeight: 52,
    fontSize: 16,
    color: colors.text,
  },
  pill: {
    backgroundColor: 'rgba(20,24,38,0.75)',
    borderRadius: 999,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  pillSmall: { paddingVertical: space.sm, paddingHorizontal: space.md },
  pillText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  demo: { alignSelf: 'stretch', gap: space.xs },
  demoTitle: { color: '#fff', fontSize: 12, opacity: 0.8 },
  demoRow: { gap: space.sm },
  permTitle: { color: '#fff', fontSize: 20, fontWeight: '700', textAlign: 'center' },
  permBody: { color: '#ddd', fontSize: 15, textAlign: 'center' },
});
