const HASH_PREFIX = "#code=";

function encodeBase64Utf8(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function decodeBase64Utf8(value) {
  const binary = atob(value);
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function writeSharedCode(source) {
  try {
    const encoded = encodeBase64Utf8(source);
    history.replaceState(null, "", `${location.pathname}${location.search}${HASH_PREFIX}${encoded}`);
  } catch (error) {
    console.warn("Unable to update shareable URL:", error);
  }
}

export function readSharedCode() {
  if (!location.hash.startsWith(HASH_PREFIX)) return null;
  return decodeBase64Utf8(location.hash.slice(HASH_PREFIX.length));
}
