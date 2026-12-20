// Read text from uploaded files inside the browser.
export async function extractText(file) {
  if (file.size > 25e6) throw new Error('File is larger than 25 MB');
  const ext = file.name.split('.').pop().toLowerCase();
  if (['txt', 'md', 'markdown', 'csv'].includes(ext)) return file.text();
  if (ext === 'docx') {
    const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return r.value.replace(/\n{2,}/g, '\n');
  }
  if (ext === 'pdf') {
    const pdfjs = await import('./vendor/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.mjs';
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
    const doc = await task.promise;
    let out = '';
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await (await doc.getPage(i)).getTextContent();
      out += page.items.map((it) => it.str + (it.hasEOL ? '\n' : '')).join('') + '\n';
    }
    await task.destroy();
    return out;
  }
  throw new Error('Use a PDF, DOCX, TXT or MD file');
}
