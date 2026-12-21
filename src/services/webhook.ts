const WEBHOOK_URL = 'https://adithyakesavan.app.n8n.cloud/webhook/database-chat';

const PREFERRED_TEXT_KEYS = [
  'output',
  'reply',
  'response',
  'answer',
  'message',
  'text',
  'result',
  'content',
] as const;

function escapeMarkdownCell(value: unknown): string {
  if (value === null || value === undefined) return '—';
  const text =
    typeof value === 'object' ? JSON.stringify(value) : String(value);
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function formatObjectsAsMarkdownTable(rows: Record<string, unknown>[]): string {
  const columnSet = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      columnSet.add(key);
    }
  }
  const columns = Array.from(columnSet);
  if (columns.length === 0) return 'No records found.';

  const headerRow = `| ${columns.join(' | ')} |`;
  const dividerRow = `| ${columns.map(() => '---').join(' | ')} |`;
  const bodyRows = rows.map(
    (row) =>
      `| ${columns.map((col) => escapeMarkdownCell(row[col])).join(' | ')} |`
  );

  return [headerRow, dividerRow, ...bodyRows].join('\n');
}

function extractReadableText(payload: unknown, depth = 0): string {
  if (depth > 5) {
    return typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
  }

  if (payload === null || payload === undefined) {
    return '';
  }

  if (typeof payload === 'string') {
    const trimmed = payload.trim();
    if (!trimmed) return '';
    // Unwrap JSON strings if the webhook double-encoded its body
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    ) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        return extractReadableText(parsed, depth + 1);
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }

  if (typeof payload === 'number' || typeof payload === 'boolean') {
    return String(payload);
  }

  if (Array.isArray(payload)) {
    if (payload.length === 0) {
      return 'No results were returned for that query.';
    }

    // Handle n8n's common single-item wrapper: [{ output: "..." }] or [{ json: { ... } }]
    if (payload.length === 1) {
      return extractReadableText(payload[0], depth + 1);
    }

    // Check if every item is a plain record (likely database rows)
    const allRecords = payload.every(
      (item) => item !== null && typeof item === 'object' && !Array.isArray(item)
    );
    if (allRecords) {
      const unwrapped = (payload as Record<string, unknown>[]).map((item) =>
        'json' in item &&
        item.json !== null &&
        typeof item.json === 'object' &&
        !Array.isArray(item.json)
          ? (item.json as Record<string, unknown>)
          : item
      );

      // If each entry looks like a text message wrapper, join them cleanly
      const hasOnlyPreferredKey = unwrapped.every((obj) => {
        const keys = Object.keys(obj);
        return (
          keys.length === 1 &&
          PREFERRED_TEXT_KEYS.includes(
            keys[0] as (typeof PREFERRED_TEXT_KEYS)[number]
          )
        );
      });

      if (hasOnlyPreferredKey) {
        return unwrapped
          .map((obj) => extractReadableText(obj, depth + 1))
          .filter(Boolean)
          .join('\n\n');
      }

      return formatObjectsAsMarkdownTable(unwrapped);
    }

    return payload
      .map((item) => `- ${extractReadableText(item, depth + 1)}`)
      .join('\n');
  }

  if (typeof payload === 'object') {
    const record = payload as Record<string, unknown>;

    // Unwrap n8n `json` wrapper
    if ('json' in record && record.json !== undefined) {
      const extracted = extractReadableText(record.json, depth + 1);
      if (extracted) return extracted;
    }

    for (const key of PREFERRED_TEXT_KEYS) {
      if (key in record && record[key] !== undefined && record[key] !== null) {
        const extracted = extractReadableText(record[key], depth + 1);
        if (extracted) return extracted;
      }
    }

    if ('data' in record && record.data !== undefined && record.data !== null) {
      const extracted = extractReadableText(record.data, depth + 1);
      if (extracted) return extracted;
    }

    return '```json\n' + JSON.stringify(record, null, 2) + '\n```';
  }

  return String(payload);
}

export async function sendChatMessage(
  message: string,
  sessionId: string,
  signal?: AbortSignal
): Promise<string> {
  const response = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      sessionId,
    }),
    signal,
  });

  const rawBody = await response.text();

  if (!response.ok) {
    let detail = '';
    if (rawBody.trim()) {
      try {
        const parsed: unknown = JSON.parse(rawBody);
        detail = extractReadableText(parsed);
      } catch {
        detail = rawBody.trim().slice(0, 240);
      }
    }
    throw new Error(
      detail
        ? `Request failed (${response.status}): ${detail}`
        : `Request failed with status ${response.status}. Please try again.`
    );
  }

  const trimmedBody = rawBody.trim();
  if (!trimmedBody) {
    return 'The assistant returned an empty response. Please try asking again.';
  }

  const contentType = response.headers.get('content-type') || '';
  if (
    contentType.includes('application/json') ||
    trimmedBody.startsWith('{') ||
    trimmedBody.startsWith('[')
  ) {
    try {
      const parsed: unknown = JSON.parse(trimmedBody);
      const formatted = extractReadableText(parsed);
      return formatted || 'The assistant returned an empty response.';
    } catch {
      return trimmedBody;
    }
  }

  return trimmedBody;
}
