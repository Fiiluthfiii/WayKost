// Pembaca CSV kecil tanpa dependensi.
// Mendukung kutip ganda, baris baru di dalam kutip, BOM, dan pemisah "," atau ";"
// (Excel berbahasa Indonesia menyimpan CSV dengan titik koma).

// Baris "sep=," (petunjuk pemisah untuk Excel) di awal file.
const SEP_LINE = /^\uFEFF?sep=(.)\r?\n/i;

export function detectDelimiter(text: string) {
  const hinted = text.match(SEP_LINE);
  if (hinted) return hinted[1];
  const firstLine = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  let commas = 0;
  let semicolons = 0;
  let tabs = 0;
  let quoted = false;
  for (const char of firstLine) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === ",") commas += 1;
    else if (!quoted && char === ";") semicolons += 1;
    else if (!quoted && char === "\t") tabs += 1;
  }
  if (tabs > commas && tabs > semicolons) return "\t";
  return semicolons > commas ? ";" : ",";
}

export function parseCsv(input: string, delimiter = detectDelimiter(input)): string[][] {
  const text = input.replace(SEP_LINE, "").replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 1; }
        else quoted = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"' && field === "") quoted = true;
    else if (char === delimiter) { row.push(field); field = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  // Buang baris yang seluruhnya kosong (mis. sisa baris kosong di akhir file Excel).
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ""));
}

export function toCsvRow(values: (string | number | null | undefined)[], delimiter = ",") {
  return values.map((value) => {
    const text = value == null ? "" : String(value);
    return /["\n\r,;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(delimiter);
}
