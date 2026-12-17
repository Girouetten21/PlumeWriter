import type { ParsedManuscript } from './markdownParser';
import { parseMarkdownManuscript } from './markdownParser';

/**
 * PARSER NATIVO DE ARCHIVOS WORD (.DOCX) — Isekaiser
 * =============================================================================
 * Lee y extrae el contenido estructurado de archivos .docx de Microsoft Word.
 * 100% nativo en TypeScript sin dependencias externas.
 * Compatible con Chromium, Edge, Firefox, Safari y Node.
 */

/** Descomprime un buffer Uint8Array comprimido con deflate-raw usando DecompressionStream nativo */
async function decompressDeflateRaw(compressedData: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedData as unknown as BufferSource);
    writer.close();
    const response = new Response(ds.readable);
    const buf = await response.arrayBuffer();
    return new Uint8Array(buf);
  }
  throw new Error('DecompressionStream no está disponible en este entorno.');
}

/** Extrae un archivo específico dentro de un ZIP (como word/document.xml) */
async function extractFileFromZipBuffer(
  buffer: ArrayBuffer,
  targetFileName: string
): Promise<string | null> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8');

  let offset = 0;
  while (offset + 30 < bytes.length) {
    const signature = view.getUint32(offset, true);
    if (signature !== 0x04034b50) {
      // Fin de los local headers o inicio del central directory
      break;
    }

    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const uncompressedSize = view.getUint32(offset + 22, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);

    const nameBytes = bytes.subarray(offset + 30, offset + 30 + nameLength);
    const fileName = decoder.decode(nameBytes);

    const dataStart = offset + 30 + nameLength + extraLength;
    const dataEnd = dataStart + compressedSize;

    if (fileName === targetFileName || fileName.endsWith('/' + targetFileName)) {
      const payload = bytes.subarray(dataStart, dataEnd);

      if (compressionMethod === 0) {
        // Stored (sin compresión)
        return decoder.decode(payload);
      } else if (compressionMethod === 8) {
        // Deflated
        const decompressed = await decompressDeflateRaw(payload);
        return decoder.decode(decompressed);
      } else {
        throw new Error(`Método de compresión ZIP no soportado en .docx: ${compressionMethod}`);
      }
    }

    offset = dataEnd;
  }

  return null;
}

/**
 * Extrae texto y encabezados desde el XML de Word (word/document.xml) y lo convierte a formato Markdown.
 */
export function convertDocxXmlToMarkdown(documentXml: string): string {
  // Regex parsing para compatibilidad universal (Browser DOMParser o Node/CLI)
  const paragraphMatches = documentXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
  const lines: string[] = [];

  for (const pXml of paragraphMatches) {
    // Detectar estilo de párrafo (Heading 1, Heading 2, Title, etc.)
    const styleMatch = pXml.match(/<w:pStyle\s+w:val="([^"]+)"/);
    const styleVal = styleMatch ? styleMatch[1].toLowerCase() : '';

    // Extraer runs de texto <w:r> con su formato
    const runMatches = pXml.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
    let paragraphText = '';

    for (const rXml of runMatches) {
      // Formato negrita y cursiva
      const isBold = /<w:b(\s*\/|\s+[^>]*\/>)/.test(rXml);
      const isItalic = /<w:i(\s*\/|\s+[^>]*\/>)/.test(rXml);

      // Extraer texto
      const textMatches = rXml.match(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g) || [];
      for (const tXml of textMatches) {
        const textContent = tXml.replace(/<w:t\b[^>]*>/, '').replace(/<\/w:t>/, '');
        // Decodificar entidades XML básicas
        let decoded = textContent
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'");

        if (isBold && isItalic) {
          decoded = `***${decoded}***`;
        } else if (isBold) {
          decoded = `**${decoded}**`;
        } else if (isItalic) {
          decoded = `*${decoded}*`;
        }

        paragraphText += decoded;
      }
    }

    const trimmed = paragraphText.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }

    // Clasificar según estilo de Word
    if (styleVal.includes('heading1') || styleVal.includes('title')) {
      lines.push(`# ${trimmed}`);
    } else if (styleVal.includes('heading2')) {
      lines.push(`## ${trimmed}`);
    } else if (styleVal.includes('heading3')) {
      lines.push(`### ${trimmed}`);
    } else {
      // Heurística de texto: si el texto comienza con "Capítulo" o "Acto", elevar a encabezado
      if (/^acto\s+([0-9ivxlcdm]+)/i.test(trimmed)) {
        lines.push(`# ${trimmed}`);
      } else if (/^cap[íi]tulo\s+([0-9ivxlcdm]+)/i.test(trimmed)) {
        lines.push(`## ${trimmed}`);
      } else if (/^escena\s+([0-9]+)/i.test(trimmed)) {
        lines.push(`### ${trimmed}`);
      } else {
        lines.push(paragraphText);
      }
    }
  }

  return lines.join('\n\n');
}

/**
 * Parsea un archivo Word (.docx) convirtiéndolo en una jerarquía formal de Manuscrito.
 */
export async function parseDocxFile(
  file: File | ArrayBuffer,
  fileName = 'documento.docx'
): Promise<ParsedManuscript> {
  const buffer = file instanceof File ? await file.arrayBuffer() : file;
  const documentXml = await extractFileFromZipBuffer(buffer, 'word/document.xml');

  if (!documentXml) {
    throw new Error('El archivo no es un documento de Word (.docx) válido o está dañado.');
  }

  const markdownText = convertDocxXmlToMarkdown(documentXml);
  const fallbackTitle = fileName.replace(/\.docx$/i, '');
  return parseMarkdownManuscript(markdownText, fallbackTitle);
}
