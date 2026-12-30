/** Descarga un texto como archivo, sin pasar por el servidor. */
export function downloadText(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Un momento después: revocarla enseguida cancela la descarga en Safari.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
