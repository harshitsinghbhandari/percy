// Builds small, valid PDFs with a real text layer, one page per entry.
export function makePdf(pages: string[]): Buffer {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const objs: string[] = [];
  const n = pages.length;
  // 1 catalog, 2 pages, 3 font, then per page: page obj + content obj
  objs.push("<< /Type /Catalog /Pages 2 0 R >>");
  objs.push(`<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] /Count ${n} >>`);
  objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  pages.forEach((text, i) => {
    const lines = text.match(/.{1,80}(\s|$)/g) ?? [text];
    const stream = `BT /F1 11 Tf 50 780 Td 14 TL ${lines.map((l) => `(${esc(l.trim())}) Tj T*`).join(" ")} ET`;
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`);
    objs.push(`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  });
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out);
}

export const H = "#include <simplecpp>\n";
export const DIGIT_SUM_OK = `${H}int digitSum(int n){int s=0;while(n>0){s+=n%10;n/=10;}return s;}\nmain_program{int n;cin>>n;cout<<digitSum(n)<<endl;}\n`;
export const DIGIT_SUM_BAD = `${H}int digitSum(int n){int s=0;while(n>9){s+=n%10;n/=10;}return s;}\nmain_program{int n;cin>>n;cout<<digitSum(n)<<endl;}\n`;

export async function setEditor(page: import("@playwright/test").Page, code: string) {
  await page.waitForFunction(
    () => (window as unknown as { monaco?: { editor: { getModels(): unknown[] } } }).monaco?.editor.getModels().length,
  );
  await page.evaluate(
    (c) =>
      (window as unknown as { monaco: { editor: { getModels(): { setValue(v: string): void }[] } } }).monaco.editor
        .getModels()[0]
        .setValue(c),
    code,
  );
}
