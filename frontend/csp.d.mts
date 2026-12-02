export function buildCsp(options: { apiUrl: string }): string;

export function securityHeaders(options: {
  apiUrl: string;
  isDev?: boolean;
  reportOnly?: boolean;
}): { key: string; value: string }[];
