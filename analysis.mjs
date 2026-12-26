export function decode(value, format) {
  const clean = value.replace(/\s/g, "");
  if (format === "URL") return decodeURIComponent(value);
  if (format === "Hex" && (!/^[a-f0-9]+$/i.test(clean) || clean.length % 2))
    throw Error("Invalid hex");
  const bytes =
    format === "Hex"
      ? Uint8Array.from(clean.match(/../g), (x) => parseInt(x, 16))
      : Uint8Array.from(atob(clean), (x) => x.charCodeAt(0));
  return new TextDecoder("utf8", { fatal: true }).decode(bytes);
}
export function inspect(bytes) {
  const header = Array.from(bytes.slice(0, 24), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
  const kinds = {
    "89504e47": "PNG",
    ffd8ff: "JPEG",
    25504446: "PDF",
    "504b0304": "ZIP",
    "7f454c46": "ELF",
    "4d5a": "DOS/PE",
    47494638: "GIF",
    "1f8b": "gzip",
  };
  const type =
    Object.entries(kinds).find(([k]) => header.startsWith(k))?.[1] ||
    "Unknown or text";
  const text = new TextDecoder().decode(bytes);
  return [
    type + " · " + bytes.length + " bytes",
    "Header  " + header,
    ...(text.match(/[ -~]{5,}/g) || [])
      .slice(0, 80)
      .map((s) => s.slice(0, 240)),
  ]
    .join("\n")
    .slice(0, 8000);
}
export function layers(raw) {
  let value = raw.trim();
  const steps = [];
  for (let i = 0; i < 6; i++) {
    let format = /^(?:[\da-f]{2}\s*)+$/i.test(value)
      ? "Hex"
      : /%[\da-f]{2}/i.test(value)
        ? "URL"
        : "Base64";
    try {
      const next = decode(value, format);
      if (!next || next === value || /[\x00-\x08\x0e-\x1f]/.test(next)) break;
      steps.push({ name: format, result: next });
      value = next.trim();
    } catch {
      break;
    }
  }
  return steps;
}
