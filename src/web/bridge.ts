import * as Clipboard from 'expo-clipboard';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// The BiletFlow website (ticketflow_frontend). The app shows it in the BiletFlow tab, so
// attendees, organizers and platform admins have every website feature on the phone.
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/$/, '') || null;

export function isWebsiteUrl(url: string) {
  if (!WEB_URL || !url.startsWith(WEB_URL)) return false;
  const rest = url.slice(WEB_URL.length);
  return rest === '' || '/?#'.includes(rest[0]);
}

// Sent by the website through window.ReactNativeWebView (ticketflow_frontend
// src/lib/nativeApp.ts): a WebView cannot save blob downloads and has no async
// clipboard, so the app does both.
export type FileMessage = { type: 'download'; filename: string; mimeType: string; base64: string };
type WebMessage = FileMessage | { type: 'copy'; text: string };

/** Reads a message from the WebView; null for anything else, and for pages that are not the BiletFlow website. */
export function readWebMessage(data: string, pageUrl: string): WebMessage | null {
  if (!isWebsiteUrl(pageUrl)) return null;
  try {
    const msg = JSON.parse(data) as Record<string, unknown>;
    if (msg.type === 'copy' && typeof msg.text === 'string') return { type: 'copy', text: msg.text };
    if (
      msg.type === 'download' &&
      typeof msg.filename === 'string' &&
      typeof msg.mimeType === 'string' &&
      typeof msg.base64 === 'string'
    ) {
      return { type: 'download', filename: msg.filename, mimeType: msg.mimeType, base64: msg.base64 };
    }
  } catch {}
  return null;
}

export const copyText = (text: string) => Clipboard.setStringAsync(text);

// The website picks the name; keep only its last part so the file lands where we put it.
const baseName = (filename: string) => filename.split(/[\\/]/).pop() || 'download';
// "text/csv; charset=utf-8" -> "text/csv", which Android uses to pick the file extension.
const bareType = (mimeType: string) => mimeType.split(';')[0].trim() || 'application/octet-stream';

// Tickets (PDF), CSV exports and Campaign QR images, sent to another app from the share sheet.
export async function shareFile({ filename, mimeType, base64 }: FileMessage) {
  const file = new File(Paths.cache, baseName(filename));
  file.create({ overwrite: true });
  await file.write(base64, { encoding: 'base64' });
  await Sharing.shareAsync(file.uri, { mimeType: bareType(mimeType), dialogTitle: file.name });
}

let lastFolder: string | undefined;

/**
 * Android: saves the file in a folder the user picks (Downloads, Documents, ...).
 * Returns the folder's name, or null if the user closed the picker.
 */
export async function saveFileToFolder({ filename, mimeType, base64 }: FileMessage) {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync(lastFolder);
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_PICKER_CANCELLED') return null;
    throw e;
  }
  lastFolder = folder.uri;
  const file = folder.createFile(baseName(filename), bareType(mimeType));
  await file.write(base64, { encoding: 'base64' });
  // A picked folder's name is its document id, e.g. "primary:Download/BiletFlow".
  return folder.name.split(/[:/]/).pop() || folder.name;
}
