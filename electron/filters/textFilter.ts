/**
 * Text filtering utilities for speech synthesis
 * Removes markdown syntax and other elements that shouldn't be spoken
 */

const ASCII_PATH_SEG = "[a-zA-Z0-9._@+%-]+";
// Allow Kanji/Katakana (excluding Hiragana particles) in intermediate directory segments
const DIR_PATH_SEG = "[a-zA-Z0-9._@+%\\u30A0-\\u30FF\\u4E00-\\u9FFF\\u3400-\\u4DBF-]+";
const FILE_NAME_SEG = "\\.?[a-zA-Z0-9_@+%-](?:[a-zA-Z0-9._@+%-]*[a-zA-Z0-9_@+%-])?";
const FILE_WITH_EXT_SEG = "\\.?[a-zA-Z0-9_@+%-][a-zA-Z0-9._@+%-]*\\.[a-zA-Z][a-zA-Z0-9]*";
const LINE_REF = "(?::\\d+(?:-\\d+)?(?::\\d+)?|#L\\d+(?:-L?\\d+)?)?";
const PATH_END_BOUNDARY = "(?![a-zA-Z0-9_@+%/\\\\-])";

const FILE_URL_REGEX = new RegExp(
  `file:\\/\\/(?:localhost)?\\/(?:[a-zA-Z]:\\/)?(?:${DIR_PATH_SEG}\\/)*(${FILE_NAME_SEG})\\/?${LINE_REF}${PATH_END_BOUNDARY}`,
  "g",
);

const WINDOWS_PATH_REGEX = new RegExp(
  `(?<![a-zA-Z0-9])[a-zA-Z]:[\\\\/](?:${DIR_PATH_SEG}[\\\\/])*(${FILE_NAME_SEG})[\\\\/]?${LINE_REF}${PATH_END_BOUNDARY}`,
  "g",
);

const HOME_PATH_REGEX = new RegExp(
  `(?<![a-zA-Z0-9._-])~\\/(?:${DIR_PATH_SEG}\\/)*(${FILE_NAME_SEG})\\/?${LINE_REF}${PATH_END_BOUNDARY}`,
  "g",
);

const DOT_RELATIVE_PATH_REGEX = new RegExp(
  `(?<![a-zA-Z0-9._-])\\.{1,2}[\\\\/](?:${DIR_PATH_SEG}[\\\\/])*(${FILE_NAME_SEG})[\\\\/]?${LINE_REF}${PATH_END_BOUNDARY}`,
  "g",
);

const UNIX_ABS_PATH_REGEX = new RegExp(
  `(?<![a-zA-Z0-9._:/\\\\-])\\/(?:${DIR_PATH_SEG}\\/)+(${FILE_NAME_SEG})\\/?${LINE_REF}${PATH_END_BOUNDARY}`,
  "g",
);

const RELATIVE_FILE_PATH_REGEX = new RegExp(
  `(?<![a-zA-Z0-9._:/\\\\-])(?:(?:${ASCII_PATH_SEG}[\\\\/]){2,}|[a-z0-9._@-][a-zA-Z0-9._@+-]*[\\\\/])(${FILE_WITH_EXT_SEG})${LINE_REF}${PATH_END_BOUNDARY}`,
  "g",
);

const MARKDOWN_LINK_REGEX =
  /!?\[([^\]]*)\]\((?:(?:https?:\/\/|file:\/\/|[~/.]|[a-zA-Z]:[\\/])(?:\([^()]*\)|[^()])*|(?:[^()\s]*[\\/]|[^()\s]+\.[a-zA-Z0-9]+)(?:\([^()\s]*\)|[^()\s])*)\)/g;

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Shorten file paths (absolute, home, Windows, file:// URL, and relative)
 * to just their basename (keeping file extensions) for natural speech synthesis.
 */
export function shortenFilePaths(text: string): string {
  let result = text;

  result = result.replace(FILE_URL_REGEX, (_match, name: string) => safeDecodeURIComponent(name));
  result = result.replace(WINDOWS_PATH_REGEX, "$1");
  result = result.replace(HOME_PATH_REGEX, "$1");
  result = result.replace(DOT_RELATIVE_PATH_REGEX, "$1");
  result = result.replace(UNIX_ABS_PATH_REGEX, "$1");
  result = result.replace(RELATIVE_FILE_PATH_REGEX, "$1");

  return result;
}

/**
 * Clean text for speech synthesis by removing markdown syntax and
 * replacing special characters with readable alternatives
 */
export function cleanTextForSpeech(text: string): string {
  let cleaned = text;

  // 1. Remove code blocks (```...```)
  cleaned = cleaned.replace(/```[\s\S]*?```/g, "");

  // 2. Remove XML/HTML tags (<example>, </example>, etc.)
  cleaned = cleaned.replace(/<[^>]+>/g, "");

  // 3. Remove markdown headings (##, ###, etc.)
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, "");

  // 4. Remove horizontal rules (---, ***)
  cleaned = cleaned.replace(/^[-*]{3,}$/gm, "");

  // 5. Remove table syntax (|...|)
  cleaned = cleaned.replace(/^\|.*\|$/gm, "");

  // 6. Remove blockquote markers (>)
  cleaned = cleaned.replace(/^>\s*/gm, "");

  // 7. Remove list markers (-, *)
  cleaned = cleaned.replace(/^[-*]\s+/gm, "");

  // 8. Unwrap markdown links and images ([label](url_or_path) -> label, ![](url) -> "")
  cleaned = cleaned.replace(MARKDOWN_LINK_REGEX, "$1");

  // 9. Remove URLs (https://...)
  cleaned = cleaned.replace(/https?:\/\/[^\s]+/g, "");

  // 10. Remove inline code backticks but keep the content (`...`)
  cleaned = cleaned.replace(/`([^`]+)`/g, "$1");

  // 11. Shorten file paths to basename (keep extensions)
  cleaned = shortenFilePaths(cleaned);

  // 12. Remove git commit hashes (7-40 character hex strings)
  cleaned = cleaned.replace(/\b[0-9a-f]{7,40}\b/g, "");

  return cleaned;
}

/**
 * Split text into individual sentences for sequential speech synthesis.
 * Splits on Japanese period (。), exclamation (！/!), question (？/?), and newlines.
 * Returns trimmed sentences (including empty strings as spacing information).
 */
export function splitIntoSentences(text: string): string[] {
  // Split on sentence-ending punctuation (keeping the punctuation attached) and newlines
  const parts = text.split(/(?<=[。！？!?])|[\n\r]+/);

  return parts.map((s) => s.trim());
}
