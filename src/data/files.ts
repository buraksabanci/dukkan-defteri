import { File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const MIME_JSON = 'application/json';

const isWeb = Platform.OS === 'web';

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Saves/shares a file: browser download on web, share sheet on device. */
export async function shareFile(name: string, content: string | Uint8Array, mime: string): Promise<void> {
  if (isWeb) {
    const part: BlobPart = typeof content === 'string' ? content : (content.buffer.slice(content.byteOffset, content.byteOffset + content.byteLength) as ArrayBuffer);
    const url = URL.createObjectURL(new Blob([part], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const f = new File(Paths.cache, name);
  f.create({ overwrite: true });
  await f.write(content);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Paylaşım bu cihazda kullanılamıyor.');
  await Sharing.shareAsync(f.uri, { mimeType: mime, dialogTitle: name });
}

export interface PickedFile {
  name: string;
  text(): Promise<string>;
  base64(): Promise<string>;
}

/** Opens the system file picker; null when cancelled. */
export async function pickFile(): Promise<PickedFile | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['*/*'], copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  if (isWeb && a.file) {
    const file = a.file;
    return { name: a.name, text: () => file.text(), base64: async () => toBase64(await file.arrayBuffer()) };
  }
  const f = new File(a.uri);
  return { name: a.name, text: () => f.text(), base64: () => f.base64() };
}
