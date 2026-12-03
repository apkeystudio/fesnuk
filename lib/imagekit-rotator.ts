import { prisma } from './prisma';

const IMAGEKIT_UPLOAD_ENDPOINT = 'https://upload.imagekit.io/api/v1/files/upload';

const globalForImagekit = globalThis as unknown as {
  imagekitRotationIndex?: number;
};

export interface RotatedImagekitUploadInput {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
  folder: string;
}

export interface RotatedImagekitUploadResult {
  url: string;
  fileId: string;
  server: {
    id: number;
    name: string;
    url: string;
  };
  rotationSlot: number;
  totalServers: number;
}

function takeNextStartIndex(total: number): number {
  const current = globalForImagekit.imagekitRotationIndex ?? 0;
  const normalized = ((current % total) + total) % total;
  globalForImagekit.imagekitRotationIndex = (normalized + 1) % total;
  return normalized;
}

export async function uploadToRotatedImagekit(
  input: RotatedImagekitUploadInput
): Promise<RotatedImagekitUploadResult> {
  const servers = await prisma.imagekitApi.findMany({
    orderBy: { id: 'asc' },
  });

  if (servers.length === 0) {
    throw new Error(
      'Tidak ada konfigurasi server ImageKit di database. Tambahkan server di menu Admin -> ImageKit API.'
    );
  }

  const startIdx = takeNextStartIndex(servers.length);
  const dataUri = `data:${input.mimeType};base64,${input.buffer.toString('base64')}`;
  const errors: string[] = [];

  for (let offset = 0; offset < servers.length; offset++) {
    const slot = (startIdx + offset) % servers.length;
    const server = servers[slot];

    try {
      const form = new FormData();
      form.append('file', dataUri);
      form.append('fileName', input.fileName);
      form.append('folder', input.folder);
      form.append('useUniqueFileName', 'true');

      const authHeader = `Basic ${Buffer.from(`${server.private_key}:`).toString('base64')}`;
      const res = await fetch(IMAGEKIT_UPLOAD_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          Accept: 'application/json',
        },
        body: form,
        signal: AbortSignal.timeout(20000),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        url?: string;
        fileId?: string;
        message?: string;
      };

      if (!res.ok || !payload.url) {
        errors.push(
          `${server.name}: ${payload.message || `HTTP ${res.status}`}`
        );
        continue;
      }

      // Advance global cursor past any skipped/failed server so the next request starts on the following server
      globalForImagekit.imagekitRotationIndex = (slot + 1) % servers.length;

      return {
        url: payload.url,
        fileId: payload.fileId || '',
        server: {
          id: server.id,
          name: server.name,
          url: server.url,
        },
        rotationSlot: slot + 1,
        totalServers: servers.length,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      errors.push(`${server.name}: ${msg}`);
    }
  }

  throw new Error(
    `Semua server ImageKit gagal menerima upload (${errors.join(' | ')}).`
  );
}
