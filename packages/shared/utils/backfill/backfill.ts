import fetch from 'node-fetch';

export async function backfill(connector: string, _path: string, params: any, headers: any, body: any) {
  const path = `${_path}connectors-${connector.replace(/_/g, '-')}-scheduler-http/backfill?${new URLSearchParams(
    params
  )}`;

  console.log('redirecting to', path, headers, body);

  await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    method: 'POST',
    body: JSON.stringify(body),
  });
}
