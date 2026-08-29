import { getAccessToken } from './firebaseAuth';

export const extractSpreadsheetId = (url: string): string | null => {
  const matches = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return matches ? matches[1] : null;
};

export const fetchSheetData = async (spreadsheetId: string, range: string = 'A:Z'): Promise<any[]> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Access token not available. Please sign in with Google first.');
  }

  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'Failed to fetch spreadsheet data.');
  }

  const data = await response.json();
  const rows = data.values || [];
  
  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((h: string) => h.toLowerCase().trim().replace(/\s+/g, '_'));
  
  return rows.slice(1).map((row: any[]) => {
    const rowObj: any = {};
    headers.forEach((header: string, index: number) => {
      rowObj[header] = row[index] || '';
    });
    return rowObj;
  });
};
