// Fails if a tracked text file is not valid UTF-8, starts with a byte order
// mark, or contains a replacement character (U+FFFD, the sign of an earlier
// broken conversion). Book titles and author names use Serbian letters
// (č, ć, đ, š, ž), so a wrong encoding would show up in the UI.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

const TEXT =
  /\.(c?m?[jt]sx?|json|css|html|md|ya?ml|svg|txt|conf)$|(^|\/)Dockerfile$|^\.[^/]+$|\/\.[^/]+$/;

const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"])
  .toString("utf8")
  .split("\0")
  .filter((file) => file && TEXT.test(file));

const REPLACEMENT = String.fromCharCode(0xfffd);
const decoder = new TextDecoder("utf-8", { fatal: true });
const problems = [];
for (const file of files) {
  let bytes;
  try {
    bytes = await readFile(file);
  } catch {
    continue; // deleted in the working tree
  }
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    problems.push(`${file}: starts with a byte order mark`);
    continue;
  }
  let text;
  try {
    text = decoder.decode(bytes);
  } catch {
    problems.push(`${file}: not valid UTF-8`);
    continue;
  }
  if (text.includes(REPLACEMENT)) problems.push(`${file}: contains U+FFFD (a broken character)`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Encoding OK: ${files.length} text files are valid UTF-8.`);
