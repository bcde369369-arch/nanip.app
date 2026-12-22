// Novel File Importer: Supports .txt, .md, .zip, .epub with UTF-8 / EUC-KR auto-detection

export function decodeKoreanBytes(bytes) {
  if (!bytes || bytes.length === 0) return '';
  // Strip UTF-8 BOM if present
  let view = bytes;
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    view = bytes.subarray(3);
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(view);
  } catch {
    try {
      return new TextDecoder('euc-kr').decode(view);
    } catch {
      return new TextDecoder('utf-8').decode(view);
    }
  }
}

export function stripHtmlToText(html) {
  return String(html || '')
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(?:br|\/p|\/div|\/h[1-6]|\/li)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function inflateRawBytes(compressedBytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('현재 브라우저는 압축 해제를 지원하지 않습니다. 최신 Chrome/Edge/Safari를 사용해 주세요.');
  }
  const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const ab = await new Response(stream).arrayBuffer();
  return new Uint8Array(ab);
}

export async function extractTextEntriesFromZip(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const dv = new DataView(arrayBuffer);

  // Locate End of Central Directory signature (0x06054b50) from the end
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('유효한 ZIP/EPUB 압축 파일이 아닙니다.');
  }

  const totalEntries = dv.getUint16(eocdOffset + 10, true);
  let cdOffset = dv.getUint32(eocdOffset + 16, true);
  const entries = [];

  for (let i = 0; i < totalEntries; i++) {
    if (cdOffset + 46 > bytes.length || dv.getUint32(cdOffset, true) !== 0x02014b50) {
      break;
    }
    const method = dv.getUint16(cdOffset + 10, true);
    const compressedSize = dv.getUint32(cdOffset + 20, true);
    const nameLen = dv.getUint16(cdOffset + 28, true);
    const extraLen = dv.getUint16(cdOffset + 30, true);
    const commentLen = dv.getUint16(cdOffset + 32, true);
    const localHeaderOffset = dv.getUint32(cdOffset + 42, true);

    const nameBytes = bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen);
    const name = decodeKoreanBytes(nameBytes);
    cdOffset += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith('/') || name.includes('__MACOSX/')) continue;
    const lower = name.toLowerCase();
    const isText = /\.(txt|md|xhtml|html|htm)$/.test(lower);
    if (!isText) continue;

    // Read local file header to find exact payload offset
    if (localHeaderOffset + 30 > bytes.length || dv.getUint32(localHeaderOffset, true) !== 0x04034b50) {
      continue;
    }
    const localNameLen = dv.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = dv.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compressedSize);

    let fileBytes;
    if (method === 0) {
      fileBytes = rawSlice;
    } else if (method === 8) {
      fileBytes = await inflateRawBytes(rawSlice);
    } else {
      continue; // Skip unsupported compression methods
    }

    const decoded = decodeKoreanBytes(fileBytes);
    const content = /\.(xhtml|html|htm)$/.test(lower) ? stripHtmlToText(decoded) : decoded.trim();
    if (content.length > 0) {
      entries.push({ name, content });
    }
  }

  // Natural numeric sort (1화 -> 2화 -> 10화)
  entries.sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true, sensitivity: 'base' }));

  // For EPUB, exclude tiny TOC/nav files if real chapters exist
  const filtered =
    entries.length > 2
      ? entries.filter(e => !/(?:^|\/)(?:toc|nav|cover)\.(?:xhtml|html)$/i.test(e.name))
      : entries;

  return filtered.length > 0 ? filtered : entries;
}

export async function importNovelFile(file) {
  const fileName = file?.name || 'novel.txt';
  const lower = fileName.toLowerCase();
  const titleSuggestion = fileName.replace(/\.[^.]+$/, '');

  if (/\.(rar|7z|alz|egg)$/.test(lower)) {
    throw new Error('RAR/7Z/ALZ 압축은 브라우저에서 직접 풀 수 없습니다. .zip 또는 .epub 형식으로 변환해 올려주세요.');
  }

  const ab = await file.arrayBuffer();

  if (/\.(zip|epub)$/.test(lower)) {
    const entries = await extractTextEntriesFromZip(ab);
    if (entries.length === 0) {
      throw new Error('압축 파일 안에서 읽을 수 있는 소설 텍스트(.txt/.md/.xhtml)를 찾지 못했습니다.');
    }
    const merged = entries.map(e => e.content).join('\n\n');
    return {
      text: merged,
      fileCount: entries.length,
      format: lower.endsWith('.epub') ? 'EPUB' : 'ZIP',
      titleSuggestion
    };
  }

  const bytes = new Uint8Array(ab);
  const raw = decodeKoreanBytes(bytes);
  const text = /\.(html|htm|xhtml)$/.test(lower) ? stripHtmlToText(raw) : raw.trim();
  return {
    text,
    fileCount: 1,
    format: 'TEXT',
    titleSuggestion
  };
}
