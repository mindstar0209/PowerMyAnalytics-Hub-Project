export function queryString(obj) {
  // In node 10 can be replaced with "String(new URLSearchParams(obj))"
  return Object.keys(obj).reduce((a, k) => {
    const values = Array.isArray(obj[k]) ? obj[k] : [obj[k]];
    return values.reduce((b, v) => b.concat([k + '=' + encodeURIComponent(v)]), a);
  }, []).join('&')
}
