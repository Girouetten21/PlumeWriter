/**
 * ZIP WRITER NATIVO — Isekaiser
 * =============================================================================
 * Generador de archivos ZIP estándar (PKWARE ZIP) 100% nativo en TypeScript.
 * Sin dependencias externas de npm. Compatible con Chrome, Edge, Firefox, Safari y Node.
 * Soporta compresión Deflate nativa vía CompressionStream ('deflate-raw') y fallback a Store.
 */

// Tabla CRC32 precalculada
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c;
}

export function calculateCrc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipFileEntry {
  name: string;
  data: Uint8Array | string;
  lastModified?: Date;
}

/** Comprime un Uint8Array usando el Web Stream API nativo deflate-raw si está disponible */
async function compressDeflateRaw(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(data as unknown as BufferSource);
    writer.close();
    const response = new Response(cs.readable);
    const buf = await response.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

/** Codifica fecha/hora DOS (formato de 16-bit time y 16-bit date) */
function getDosDateTime(d: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, d.getFullYear());
  const dosDate = ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  return { dosTime, dosDate };
}

/** Empaqueta una lista de archivos en un Blob ZIP estándar */
export async function createZipArchive(files: ZipFileEntry[]): Promise<Blob> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const centralDirParts: Uint8Array[] = [];

  let currentOffset = 0;

  for (const file of files) {
    const rawData = typeof file.data === 'string' ? encoder.encode(file.data) : file.data;
    const nameBytes = encoder.encode(file.name);
    const modDate = file.lastModified || new Date();
    const { dosTime, dosDate } = getDosDateTime(modDate);
    const crc = calculateCrc32(rawData);

    // Intentar comprimir con deflate-raw
    const compressedData = await compressDeflateRaw(rawData);
    const isCompressed = compressedData !== null && compressedData.length < rawData.length;
    const payload = isCompressed && compressedData ? compressedData : rawData;
    const compressionMethod = isCompressed ? 8 : 0; // 8 = Deflated, 0 = Stored

    // Local file header (30 bytes + name length)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lView = new DataView(localHeader.buffer);
    lView.setUint32(0, 0x04034b50, true); // Local file header signature
    lView.setUint16(4, 20, true); // Version needed to extract (2.0)
    lView.setUint16(6, 0x0800, true); // General purpose flag (bit 11 = UTF-8)
    lView.setUint16(8, compressionMethod, true); // Compression method
    lView.setUint16(10, dosTime, true);
    lView.setUint16(12, dosDate, true);
    lView.setUint32(14, crc, true); // CRC-32
    lView.setUint32(18, payload.length, true); // Compressed size
    lView.setUint32(22, rawData.length, true); // Uncompressed size
    lView.setUint16(26, nameBytes.length, true); // File name length
    lView.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    parts.push(localHeader);
    parts.push(payload);

    // Central directory header (46 bytes + name length)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cView = new DataView(centralHeader.buffer);
    cView.setUint32(0, 0x02014b50, true); // Central directory file header signature
    cView.setUint16(4, 20, true); // Version made by
    cView.setUint16(6, 20, true); // Version needed
    cView.setUint16(8, 0x0800, true); // Flags (UTF-8)
    cView.setUint16(10, compressionMethod, true);
    cView.setUint16(12, dosTime, true);
    cView.setUint16(14, dosDate, true);
    cView.setUint32(16, crc, true);
    cView.setUint32(20, payload.length, true);
    cView.setUint32(24, rawData.length, true);
    cView.setUint16(28, nameBytes.length, true);
    cView.setUint16(30, 0, true); // Extra field length
    cView.setUint16(32, 0, true); // File comment length
    cView.setUint16(34, 0, true); // Disk number start
    cView.setUint16(36, 0, true); // Internal file attributes
    cView.setUint32(38, 0, true); // External file attributes
    cView.setUint32(42, currentOffset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralDirParts.push(centralHeader);
    currentOffset += localHeader.length + payload.length;
  }

  // Offset del Central Directory
  const centralDirOffset = currentOffset;
  let centralDirSize = 0;
  for (const part of centralDirParts) {
    centralDirSize += part.length;
  }

  // End of central directory record (EOCD, 22 bytes)
  const eocd = new Uint8Array(22);
  const eView = new DataView(eocd.buffer);
  eView.setUint32(0, 0x06054b50, true); // EOCD signature
  eView.setUint16(4, 0, true); // Number of this disk
  eView.setUint16(6, 0, true); // Disk where central directory starts
  eView.setUint16(8, files.length, true); // Number of central directory records on this disk
  eView.setUint16(10, files.length, true); // Total number of central directory records
  eView.setUint32(12, centralDirSize, true); // Size of central directory
  eView.setUint32(16, centralDirOffset, true); // Offset of start of central directory
  eView.setUint16(20, 0, true); // ZIP file comment length

  const allChunks = [...parts, ...centralDirParts, eocd];
  return new Blob(allChunks as BlobPart[], { type: 'application/zip' });
}
