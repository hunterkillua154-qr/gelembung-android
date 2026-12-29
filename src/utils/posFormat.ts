import { SaleTransaction, StoreProfile } from '../types/posTypes';

export function formatRupiah(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const absFormatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.abs(safe));
  return safe < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTimeId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function generateInvoiceNumber(existing: SaleTransaction[], now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const prefix = `INV-${y}${m}${d}-`;
  let maxSeq = 0;
  for (const tx of existing) {
    if (tx.invoiceNumber.startsWith(prefix)) {
      const seq = Number(tx.invoiceNumber.slice(prefix.length));
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function buildReceiptText(tx: SaleTransaction, profile: StoreProfile): string {
  const line = '--------------------------------';
  const lines: string[] = [
    profile.storeName.toUpperCase(),
    profile.address,
    `Telp: ${profile.phone}`,
    line,
    `No     : ${tx.invoiceNumber}`,
    `Tanggal: ${formatDateTimeId(tx.createdAt)}`,
    tx.buyerName ? `Pembeli: ${tx.buyerName}` : '',
    `Bayar  : ${tx.paymentMethod}`,
    line,
  ].filter(Boolean);

  for (const item of tx.items) {
    lines.push(`${item.productName}`);
    lines.push(
      `  ${item.quantity} ${item.unit} x ${formatRupiah(item.sellPrice)} = ${formatRupiah(item.subtotal)}`
    );
    if (item.note.trim()) {
      lines.push(`  Catatan: ${item.note.trim()}`);
    }
  }

  lines.push(line);
  lines.push(`Subtotal  : ${formatRupiah(tx.subtotal)}`);
  if (tx.discountAmount > 0) {
    lines.push(`Diskon    : -${formatRupiah(tx.discountAmount)}`);
  }
  if (tx.taxAmount > 0) {
    lines.push(`${profile.taxLabel || 'Pajak'} (${tx.taxPercent}%): ${formatRupiah(tx.taxAmount)}`);
  }
  lines.push(`TOTAL     : ${formatRupiah(tx.totalAmount)}`);
  if (tx.paymentMethod === 'Tunai') {
    lines.push(`Diterima  : ${formatRupiah(tx.cashReceived)}`);
    lines.push(`Kembali   : ${formatRupiah(tx.changeAmount)}`);
  }
  lines.push(line);
  if (profile.receiptFooter.trim()) {
    lines.push(profile.receiptFooter.trim());
  }
  return lines.join('\n');
}

export function downloadCsvFile(filename: string, rows: Array<Array<string | number>>): void {
  const escaped = rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? '');
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob(['\uFEFF' + escaped], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

export function triggerPrintHtml(title: string, bodyHtml: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(`<!doctype html>
  <html lang="id">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #112A1E; margin: 24px; }
      h1, h2 { font-family: 'Playfair Display', Georgia, serif; margin: 0 0 8px; }
      table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
      th, td { border-bottom: 1px solid #DDEBDD; padding: 8px 6px; text-align: left; }
      th { color: #0F5132; }
      .num { text-align: right; font-variant-numeric: tabular-nums; }
      .receipt { width: 58mm; margin: 0 auto; font-family: monospace; font-size: 11px; white-space: pre-wrap; }
      @media print { body { margin: 12px; } }
    </style>
  </head>
  <body>${bodyHtml}</body>
  </html>`);
  doc.close();
  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
  setTimeout(() => {
    document.body.removeChild(iframe);
  }, 1500);
}

export async function shareOrDownloadReceiptPng(
  tx: SaleTransaction,
  profile: StoreProfile
): Promise<'shared' | 'downloaded'> {
  const lines = buildReceiptText(tx, profile).split('\n');
  const lineHeight = 24;
  const paddingX = 28;
  const paddingY = 32;
  const width = 460;
  const height = Math.max(260, lines.length * lineHeight + paddingY * 2);

  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas tidak tersedia');
  }

  ctx.scale(2, 2);
  ctx.fillStyle = '#FAF7F0';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(201, 169, 97, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  ctx.fillStyle = '#112A1E';
  ctx.font = '14px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  lines.forEach((line, idx) => {
    ctx.fillStyle = idx === 0 ? '#0F5132' : '#112A1E';
    ctx.font =
      idx === 0
        ? 'bold 15px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
        : '13px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(line, paddingX, paddingY + idx * lineHeight);
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Gagal membuat gambar PNG'));
    }, 'image/png');
  });

  const fileName = `Struk-${tx.invoiceNumber}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] }) &&
    typeof navigator.share === 'function'
  ) {
    try {
      await navigator.share({
        title: `Struk ${tx.invoiceNumber}`,
        files: [file],
      });
      return 'shared';
    } catch {
      // Lanjutkan unduh file bila pengguna membatalkan share sheet
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
  return 'downloaded';
}

