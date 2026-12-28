/** JWT sin firma válida, solo para pruebas del cliente. */
export function fakeToken(expiresInSeconds: number): string {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + expiresInSeconds;
  return `header.${btoa(JSON.stringify({ iat, exp }))}.signature`;
}
