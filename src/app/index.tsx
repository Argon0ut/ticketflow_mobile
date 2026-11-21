import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, BackHandler, Linking, Platform, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

import { Button, Centered, Loading } from '@/components/ui';
import { useI18n } from '@/i18n';
import { colors } from '@/theme';
import {
  copyText,
  type FileMessage,
  isWebsiteUrl,
  readWebMessage,
  saveFileToFolder,
  shareFile,
  WEB_URL,
} from '@/web/bridge';

// Links to other sites (and mailto:, tel:) open outside the app.
function keepWebsiteInApp(request: ShouldStartLoadRequest) {
  if (isWebsiteUrl(request.url) || /^(about|blob|data):/.test(request.url)) return true;
  Linking.openURL(request.url).catch(() => {});
  return false;
}

export default function WebsiteScreen() {
  const { t } = useI18n();
  // react-native-webview defaults its extra-props parameter to `undefined`, which turns
  // every prop into `never` under TypeScript 6; `object` adds no props.
  const webView = useRef<WebView<object>>(null);
  const [canGoBack, setCanGoBack] = useState(false);

  // The Android back button walks the website's history before leaving the app.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!canGoBack) return false;
        webView.current?.goBack();
        return true;
      });
      return () => sub.remove();
    }, [canGoBack]),
  );

  // iOS's share sheet has "Save to Files"; Android's has no save option, so Android asks first.
  const offerFile = (file: FileMessage) => {
    const failed = () => Alert.alert(t('web.fileFailed'));
    const share = () => shareFile(file).catch(failed);
    if (Platform.OS !== 'android') return void share();
    const save = () =>
      saveFileToFolder(file).then((folder) => folder && Alert.alert(t('web.saved', { folder })), failed);
    Alert.alert(file.filename, undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('web.share'), onPress: share },
      { text: t('web.save'), onPress: save },
    ]);
  };

  const onMessage = (event: WebViewMessageEvent) => {
    const msg = readWebMessage(event.nativeEvent.data, event.nativeEvent.url);
    if (msg?.type === 'copy') copyText(msg.text).catch(() => {});
    else if (msg?.type === 'download') offerFile(msg);
  };

  if (!WEB_URL) {
    return (
      <Centered>
        <Text style={styles.message}>{t('web.notConfigured')}</Text>
      </Centered>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <WebView<object>
        ref={webView}
        source={{ uri: WEB_URL }}
        onNavigationStateChange={(nav) => setCanGoBack(nav.canGoBack)}
        onShouldStartLoadWithRequest={keepWebsiteInApp}
        onMessage={onMessage}
        startInLoadingState
        renderLoading={() => <Loading />}
        renderError={() => (
          <Centered>
            <Text style={styles.message} accessibilityRole="alert">
              {t('web.loadFailed')}
            </Text>
            <Button title={t('common.retry')} variant="secondary" onPress={() => webView.current?.reload()} />
          </Centered>
        )}
        // target="_blank" and window.open stay in this WebView on Android.
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures
        webviewDebuggingEnabled={__DEV__}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  message: { fontSize: 16, color: colors.text, textAlign: 'center' },
});
