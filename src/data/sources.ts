// อ่านรหัสและชื่อแหล่งจากตารางใน SOURCES.md

export interface SourceInfo {
  title: string;
  url: string | null;
}

// อ่านรหัสแหล่งจากคอลัมน์ซ้ายของตารางใน SOURCES.md
export function parseSourceCodes(markdown: string): Set<string> {
  const codes = new Set<string>();
  for (const line of markdown.split("\n")) {
    const match = line.match(/^\|\s*([A-Z][A-Z0-9-]+)\s*\|/);
    if (match) codes.add(match[1]!);
  }
  return codes;
}

// อ่านชื่อและลิงก์ของแต่ละแหล่งจากตารางใน SOURCES.md คืน Map ของ รหัส => { title, url }
export function parseSourceNames(markdown: string): Map<string, SourceInfo> {
  const names = new Map<string, SourceInfo>();
  for (const line of markdown.split("\n")) {
    const match = line.match(/^\|\s*([A-Z][A-Z0-9-]+)\s*\|\s*(.+?)\s*\|/);
    if (!match) continue;
    const [title, url = null] = match[2]!.split(/\s+—\s+(?=https:)/);
    names.set(match[1]!, { title: title!, url: url?.split(" ")[0] ?? null });
  }
  return names;
}
