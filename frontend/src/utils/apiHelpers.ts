/** Parse a fetch response as a JSON array; returns [] on error or non-array payloads. */
export async function fetchJsonArray<T = unknown>(
  url: string,
  headers: Record<string, string>,
): Promise<T[]> {
  try {
    const response = await fetch(url, { headers });
    if (!response.ok) return [];

    const data = await response.json();
    if (Array.isArray(data)) return data;

    if (data && typeof data === 'object') {
      const record = data as Record<string, unknown>;
      for (const key of ['data', 'students', 'hostels', 'wardens', 'complaints']) {
        if (Array.isArray(record[key])) return record[key] as T[];
      }
    }

    return [];
  } catch {
    return [];
  }
}

/** Parse attendance summary; returns a safe default row when the service is unavailable. */
export async function fetchAttendanceSummary(
  url: string,
  headers: Record<string, string>,
): Promise<Array<{ present?: number; absent?: number; leave?: number }>> {
  try {
    const response = await fetch(url, { headers });
    if (!response.ok) return [{}];

    const data = await response.json();
    return Array.isArray(data) ? data : [{}];
  } catch {
    return [{}];
  }
}
