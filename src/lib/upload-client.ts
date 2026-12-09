import type { UploadTarget } from "@/lib/storage-rules";

// Envoi direct du navigateur vers le stockage (URL signée). Le fichier ne passe jamais par une Server Action.
export function uploadFile(target: UploadTarget, file: Blob, onProgress?: (percent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(target.method, target.url);
    for (const [name, value] of Object.entries(target.headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Envoi refusé.")));
    xhr.onerror = () => reject(new Error("Envoi impossible."));
    xhr.send(file);
  });
}
