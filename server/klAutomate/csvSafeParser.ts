export const CSV_SAFETY_LIMITS = {
  maxBytes: 200_000,
  maxRows: 1000,
  maxColumns: 40,
  maxSampleRows: 8,
} as const;

export interface CsvColumnProfile {
  name: string;
  nonEmptyCount: number;
  emptyCount: number;
  uniqueCount: number;
  inferredType: 'number' | 'text' | 'empty';
  min?: number;
  max?: number;
  mean?: number;
  topValues: Array<{ value: string; count: number }>;
}

export interface CsvProfileResult {
  rowCount: number;
  columnCount: number;
  headers: string[];
  columns: CsvColumnProfile[];
  sampleRows: Array<Record<string, string>>;
  truncatedRows: boolean;
}

/**
 * Deterministic RFC-4180-style CSV parser without eval or unsafe regexes.
 * Enforces byte, row, and column limits so large uploads cannot stall Node.js.
 */
export function parseCsvSafely(rawCsv: string): { ok: true; data: CsvProfileResult } | { ok: false; error: string } {
  const byteLength = Buffer.byteLength(rawCsv, 'utf8');
  if (byteLength === 0 || !rawCsv.trim()) {
    return { ok: false, error: 'CSV input is empty. Please provide a header row and at least one data row.' };
  }
  if (byteLength > CSV_SAFETY_LIMITS.maxBytes) {
    return { ok: false, error: `CSV exceeds maximum allowed size of ${Math.round(CSV_SAFETY_LIMITS.maxBytes / 1000)} KB.` };
  }

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let truncatedRows = false;

  for (let i = 0; i < rawCsv.length; i += 1) {
    const ch = rawCsv[i];
    const next = rawCsv[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      if (currentRow.length >= CSV_SAFETY_LIMITS.maxColumns) {
        return { ok: false, error: `CSV exceeds maximum allowed column count (${CSV_SAFETY_LIMITS.maxColumns}).` };
      }
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') i += 1;
      currentRow.push(currentField.trim());
      currentField = '';
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
        if (rows.length > CSV_SAFETY_LIMITS.maxRows + 1) {
          truncatedRows = true;
          rows.pop();
          break;
        }
      }
      currentRow = [];
    } else {
      currentField += ch;
    }
  }

  if (inQuotes) {
    return { ok: false, error: 'Malformed CSV: unclosed quote detected.' };
  }

  if (!truncatedRows) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one data row.' };
  }

  const rawHeaders = rows[0] ?? [];
  const columnCount = rawHeaders.length;
  if (columnCount === 0 || columnCount > CSV_SAFETY_LIMITS.maxColumns) {
    return { ok: false, error: `CSV column count must be between 1 and ${CSV_SAFETY_LIMITS.maxColumns}.` };
  }

  const headers = rawHeaders.map((h, idx) => (h.trim() || `column_${idx + 1}`).slice(0, 80));
  const dataRows = rows.slice(1);

  const columns: CsvColumnProfile[] = headers.map((name, colIdx) => {
    let emptyCount = 0;
    const freq = new Map<string, number>();
    const nums: number[] = [];

    for (const row of dataRows) {
      const val = (row[colIdx] ?? '').trim();
      if (!val) {
        emptyCount += 1;
        continue;
      }
      freq.set(val, (freq.get(val) ?? 0) + 1);
      const parsed = Number(val);
      if (Number.isFinite(parsed)) {
        nums.push(parsed);
      }
    }

    const nonEmptyCount = dataRows.length - emptyCount;
    const isNumeric = nonEmptyCount > 0 && nums.length === nonEmptyCount;
    const topValues = [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([value, count]) => ({ value: value.slice(0, 60), count }));

    if (nonEmptyCount === 0) {
      return { name, nonEmptyCount, emptyCount, uniqueCount: 0, inferredType: 'empty', topValues };
    }

    if (isNumeric) {
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const sum = nums.reduce((acc, n) => acc + n, 0);
      return {
        name,
        nonEmptyCount,
        emptyCount,
        uniqueCount: freq.size,
        inferredType: 'number',
        min: Number(min.toFixed(4)),
        max: Number(max.toFixed(4)),
        mean: Number((sum / nums.length).toFixed(4)),
        topValues,
      };
    }

    return {
      name,
      nonEmptyCount,
      emptyCount,
      uniqueCount: freq.size,
      inferredType: 'text',
      topValues,
    };
  });

  const sampleRows = dataRows.slice(0, CSV_SAFETY_LIMITS.maxSampleRows).map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (row[idx] ?? '').slice(0, 120);
    });
    return obj;
  });

  return {
    ok: true,
    data: {
      rowCount: dataRows.length,
      columnCount,
      headers,
      columns,
      sampleRows,
      truncatedRows,
    },
  };
}
