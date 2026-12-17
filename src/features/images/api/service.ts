import { apiClient } from '@/lib/api-client';
import { sendFile, type UploadTarget } from '@/lib/send-file';

export async function uploadImage(
  file: File,
  signal: AbortSignal,
  onProgress: (share: number) => void
): Promise<string> {
  const { id, upload } = await apiClient<{ id: string; upload: UploadTarget }>('/admin/images', {
    method: 'POST',
    body: JSON.stringify({ size: file.size }),
    signal
  });
  await sendFile(upload, file, { signal, onProgress });
  const { url } = await apiClient<{ url: string }>(`/admin/images/${id}/complete`, {
    method: 'POST',
    signal
  });
  return new URL(url, window.location.origin).href;
}
