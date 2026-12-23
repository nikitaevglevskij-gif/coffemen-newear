export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* Older browsers or denied clipboard access: try a local fallback. */
  }
  const previous = document.activeElement as HTMLElement | null;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;top:0;left:-9999px;font-size:16px;";
  document.body.appendChild(field);
  field.select();
  field.setSelectionRange(0, text.length);
  let success = false;
  try {
    success = document.execCommand("copy");
  } catch {
    /* Offer manual selection in the UI. */
  }
  field.remove();
  previous?.focus({ preventScroll: true });
  return success;
}
