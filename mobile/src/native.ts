/** Everything that touches the phone itself. */
import { Capacitor } from "@capacitor/core";
import { Camera } from "@capacitor/camera";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { Browser } from "@capacitor/browser";
import { SecureStorage } from "@aparajita/capacitor-secure-storage";
import { BiometricAuth } from "@aparajita/capacitor-biometric-auth";
import { MAX_PAGES } from "./config";

export const isPhone = Capacitor.isNativePlatform();

/** Encrypted with a key held in the Android Keystore. */
export const vault = {
  getItem: (k: string): Promise<string | null> => SecureStorage.getItem(k),
  setItem: (k: string, v: string): Promise<void> => SecureStorage.setItem(k, v),
  removeItem: (k: string): Promise<void> => SecureStorage.removeItem(k),
};

/** True while the camera, a picker or the share sheet is open, so returning
 *  from them does not trigger the app lock. */
let outside = false;
export const isOutside = () => outside;
async function away<T>(work: () => Promise<T>): Promise<T> {
  outside = true;
  try {
    return await work();
  } finally {
    setTimeout(() => (outside = false), 1500);
  }
}

const LONG_EDGE = 2400;

/** Straighten, shrink and re-save as JPEG. This also drops the photo's hidden
 *  data (place, time, phone model). */
export async function cleanPhoto(source: Blob, page: number): Promise<File> {
  const bitmap = await createImageBitmap(source); // turned upright by default; naming the option breaks older phones
  const scale = Math.min(1, LONG_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const g = canvas.getContext("2d");
  if (!g) throw new Error("canvas");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error("photo");
  return new File([blob], `page-${page}.jpg`, { type: "image/jpeg" });
}

async function readThenRemove(item: { uri?: string; webPath?: string }): Promise<Blob> {
  const url = item.webPath ?? (item.uri ? Capacitor.convertFileSrc(item.uri) : "");
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("photo");
    return await res.blob();
  } finally {
    // The camera and gallery leave a copy in the app's temporary folder.
    if (item.uri?.startsWith("file:")) await Filesystem.deleteFile({ path: item.uri }).catch(() => {});
  }
}

/** The camera tool also leaves its own full-size copy behind. Remove every photo
 *  or PDF from the app's temporary folders: after each use and at every start. */
export async function clearLeftovers() {
  if (!isPhone) return;
  for (const [directory, path] of [[Directory.Cache, ""], [Directory.External, "Pictures"]] as const) {
    const { files } = await Filesystem.readdir({ directory, path }).catch(() => ({ files: [] }));
    for (const f of files)
      if (f.type === "file" && /\.(jpe?g|png|webp|heic|pdf)$/i.test(f.name))
        await Filesystem.deleteFile({ directory, path: path ? `${path}/${f.name}` : f.name }).catch(() => {});
  }
}

const cancelled = (e: unknown) => /cancel/i.test(String((e as Error)?.message ?? e)) || (e as { code?: string })?.code === "OS-PLUG-CAMR-0006";

/** null = the person closed the camera. */
export async function takePhoto(page: number): Promise<File | null> {
  try {
    const shot = await away(() => Camera.takePhoto({ quality: 92, correctOrientation: true, saveToGallery: false, editable: "no" }));
    return await cleanPhoto(await readThenRemove(shot), page);
  } catch (e) {
    if (cancelled(e)) return null;
    // Only in the build used by the automatic test, never in the app people install.
    if (import.meta.env.VITE_EXTRA_CONNECT) console.warn("photo:", String((e as Error)?.message ?? e), (e as { code?: string })?.code ?? "");
    throw e;
  } finally {
    await clearLeftovers();
  }
}

export async function pickPhotos(have: number): Promise<File[]> {
  try {
    const room = MAX_PAGES - have;
    const picked = await away(() => Camera.chooseFromGallery({ allowMultipleSelection: true, limit: room, quality: 92, targetWidth: LONG_EDGE, targetHeight: LONG_EDGE }));
    const files: File[] = [];
    for (const [i, r] of picked.results.entries()) {
      const blob = await readThenRemove(r);
      if (i < room) files.push(await cleanPhoto(blob, have + i + 1));
    }
    return files;
  } catch (e) {
    if (cancelled(e)) return [];
    throw e;
  } finally {
    await clearLeftovers();
  }
}

/** Marks that a system file picker is opening (used for the PDF chooser). */
export function expectPicker() {
  outside = true;
  const back = () => {
    setTimeout(() => (outside = false), 1500);
    window.removeEventListener("focus", back);
  };
  window.addEventListener("focus", back);
}

const SHARE_DIR = "share";

/** Remove any PDF left from an earlier share. Runs at every start. */
export async function clearShared() {
  await Filesystem.rmdir({ path: SHARE_DIR, directory: Directory.Cache, recursive: true }).catch(() => {});
}

export async function sharePdf(pdf: Blob, title: string) {
  const bytes = new Uint8Array(await pdf.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  await clearShared();
  const { uri } = await Filesystem.writeFile({
    path: `${SHARE_DIR}/ReadMyReport-summary.pdf`,
    data: btoa(text),
    directory: Directory.Cache,
    recursive: true,
  });
  await away(() => Share.share({ title, files: [uri] })).catch((e) => {
    if (!cancelled(e)) throw e;
  });
}

export const openPage = (url: string) => away(() => Browser.open({ url, toolbarColor: "#FAF7F2" }));

export async function canLock(): Promise<boolean> {
  if (!isPhone) return false;
  return (await BiometricAuth.checkBiometry()).deviceIsSecure;
}

/** Fingerprint, face or the phone's own PIN. False when it was not confirmed. */
export async function unlock(title: string, cancel: string): Promise<boolean> {
  try {
    await away(() => BiometricAuth.authenticate({ androidTitle: title, reason: title, cancelTitle: cancel, allowDeviceCredential: true }));
    return true;
  } catch {
    return false;
  }
}
