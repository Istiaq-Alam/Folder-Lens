interface FileEntry {
  name: string;
  size: number;
}

type Formatter = (entry: FileEntry) => string;

const formatBytes: Formatter = (entry) => {
  const kb = entry.size / 1024;
  return `${entry.name} — ${kb.toFixed(1)} KB`;
};

function summarize(entries: FileEntry[]): string[] {
  return entries
    .filter((entry) => entry.size > 0)
    .sort((a, b) => b.size - a.size)
    .map(formatBytes);
}

const files: FileEntry[] = [
  { name: 'index.html', size: 204800 },
  { name: 'theme.css', size: 49152 },
  { name: 'empty.txt', size: 0 },
];

console.log(summarize(files));
