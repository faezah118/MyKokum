import React, { useRef, useState } from 'react';
import { Printer, X, FileText, CheckCircle, Award, Download, RefreshCw } from 'lucide-react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { RekodKokurikulum, SystemSettings } from '../types';
import { formatTarikhMY, DEFAULT_SYSTEM_SETTINGS } from '../utils/storage';

interface OPRModalProps {
  record: RekodKokurikulum | null;
  systemSettings?: SystemSettings;
  onClose: () => void;
}

const fetchImageAsDataUrl = async (url: string): Promise<string | null> => {
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

export const OPRModal: React.FC<OPRModalProps> = ({
  record,
  systemSettings = DEFAULT_SYSTEM_SETTINGS,
  onClose,
}) => {
  const oprAreaRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [pdfStatusMsg, setPdfStatusMsg] = useState<string | null>(null);

  if (!record) return null;
  const schoolName = systemSettings.namaSekolah || 'SMK Madai';
  const activeLogo = systemSettings.logoUrl || '/logo_smkm.png';

  const buildPdfFileName = () => {
    const cleanUnit = (record.namaUnit || 'Unit')
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    const cleanDate = (record.tarikh || 'OPR').replace(/[^0-9-]/g, '');
    return `OPR_${cleanUnit}_${cleanDate}.pdf`;
  };

  const generateStructuredFallbackPdf = async (fileName: string) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = 210;
    let y = 14;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('KEMENTERIAN PENDIDIKAN MALAYSIA', pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFontSize(13);
    doc.text(schoolName.toUpperCase(), pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFontSize(8.5);
    doc.setTextColor(30, 64, 175);
    doc.text(
      `UNIT KOKURIKULUM ${(systemSettings.sesiLabel || 'SESI PERSEKOLAHAN 2027').toUpperCase()}`,
      pageW / 2,
      y,
      { align: 'center' }
    );
    y += 5;
    doc.setFillColor(15, 23, 42);
    doc.rect(35, y, 140, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.text('LAPORAN SATU MUKA SURAT / ONE PAGE REPORT (OPR)', pageW / 2, y + 4.8, { align: 'center' });
    y += 11;

    doc.setTextColor(15, 23, 42);
    doc.setDrawColor(30, 41, 59);
    doc.setFontSize(8.5);

    const rows: Array<[string, string]> = [
      ['UNIT KOKURIKULUM', `${record.namaUnit} (${record.kategoriUnit})`],
      ['TAJUK AKTIVITI', record.tajukAktiviti],
      [
        'TARIKH & MASA',
        `${formatTarikhMY(record.tarikh)}${record.masaMula ? ` | Sesi Petang: ${record.masaMula}` : ''}${record.masaTamat ? ` | Sesi Pagi: ${record.masaTamat}` : ''}`,
      ],
      ['PERINGKAT / JENIS', `${record.peringkat} • ${record.jenisRekod}`],
      ['TEMPAT', record.tempat],
      [
        'PENGLIBATAN',
        `${record.sasaranPenglibatan.bilanganMuridHadir}/${record.sasaranPenglibatan.jumlahAhli} Murid (${record.sasaranPenglibatan.peratusKehadiran}%) | Guru: ${record.sasaranPenglibatan.bilanganGuruHadir} Orang`,
      ],
    ];

    rows.forEach(([label, val]) => {
      const wrapped = doc.splitTextToSize(val || '-', 135);
      const rowH = Math.max(7, wrapped.length * 4.2 + 2.5);
      doc.setFillColor(248, 250, 252);
      doc.rect(12, y, 42, rowH, 'FD');
      doc.rect(54, y, 144, rowH, 'D');
      doc.setFont('helvetica', 'bold');
      doc.text(label, 14, y + 4.6);
      doc.setFont('helvetica', 'normal');
      doc.text(wrapped, 56, y + 4.6);
      y += rowH;
    });

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text('OBJEKTIF AKTIVITI', 12, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    record.objektif.forEach((obj) => {
      const lines = doc.splitTextToSize(`• ${obj}`, 184);
      doc.text(lines, 14, y);
      y += lines.length * 4.2 + 0.5;
    });

    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.text('PENCAPAIAN / HASIL IMPAK', 12, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    const pencapaianLines = doc.splitTextToSize(
      record.pencapaian || 'Aktiviti berjaya mencapai matlamat perjumpaan dengan penglibatan aktif semua ahli.',
      184
    );
    doc.text(pencapaianLines, 14, y);
    y += pencapaianLines.length * 4.2 + 3;

    doc.setFont('helvetica', 'bold');
    doc.text('RINGKASAN PELAKSANAAN AKTIVITI', 12, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    const ringkasanLines = doc.splitTextToSize(record.ringkasanAktiviti || '-', 184);
    doc.text(ringkasanLines, 14, y);
    y += ringkasanLines.length * 4.2 + 6;

    if (record.gambar && record.gambar.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text('DOKUMENTASI BERGAMBAR AKTIVITI', 12, y);
      y += 4;
      const maxImgW = 88;
      const maxImgH = 44;
      for (let i = 0; i < Math.min(4, record.gambar.length); i++) {
        const g = record.gambar[i];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const xPos = 12 + col * 94;
        const yPos = y + row * (maxImgH + 9);
        if (yPos + maxImgH > 255) break;
        const dataUrl = g.url.startsWith('data:') ? g.url : await fetchImageAsDataUrl(g.url);
        if (dataUrl) {
          try {
            const fmt = dataUrl.includes('image/png') ? 'PNG' : 'JPEG';
            doc.addImage(dataUrl, fmt, xPos, yPos, maxImgW, maxImgH);
          } catch {
            doc.rect(xPos, yPos, maxImgW, maxImgH);
          }
        } else {
          doc.rect(xPos, yPos, maxImgW, maxImgH);
        }
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'italic');
        doc.text((g.kapsyen || `Foto ${i + 1}`).slice(0, 50), xPos + maxImgW / 2, yPos + maxImgH + 4, {
          align: 'center',
        });
      }
    }

    const sigY = 266;
    doc.setDrawColor(148, 163, 184);
    doc.line(12, sigY - 6, 198, sigY - 6);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('Disediakan oleh:', 14, sigY);
    doc.setFont('helvetica', 'bold');
    doc.text(`(${record.namaPelapor || 'Guru Penyelaras'})`, 14, sigY + 12);
    doc.setFont('helvetica', 'normal');
    doc.text(record.jawatanPelapor || `Guru Penyelaras ${record.namaUnit}`, 14, sigY + 16.5);
    doc.text(`Tarikh: ${formatTarikhMY(record.tarikh)}`, 14, sigY + 21);

    doc.text('Disemak / Disahkan oleh:', 114, sigY);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `(${systemSettings.namaPkKokurikulum || DEFAULT_SYSTEM_SETTINGS.namaPkKokurikulum})`,
      114,
      sigY + 12
    );
    doc.setFont('helvetica', 'normal');
    doc.text(`Penolong Kanan Kokurikulum, ${schoolName}`, 114, sigY + 16.5);

    doc.save(fileName);
  };

  const handleDownloadPdf = async () => {
    if (!oprAreaRef.current || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    setPdfStatusMsg('Menjana fail PDF OPR...');

    const element = oprAreaRef.current;
    const restoredSrcs: Array<{ img: HTMLImageElement; originalSrc: string }> = [];
    const fileName = buildPdfFileName();

    try {
      // Pastikan gambar luaran ditukar kepada data URL supaya tidak menyekat kanvas
      const imgs = Array.from(element.querySelectorAll('img'));
      await Promise.all(
        imgs.map(async (img) => {
          const src = img.getAttribute('src') || '';
          if (src && !src.startsWith('data:') && !src.startsWith('blob:')) {
            const dataUrl = await fetchImageAsDataUrl(src);
            if (dataUrl) {
              restoredSrcs.push({ img, originalSrc: src });
              img.setAttribute('src', dataUrl);
            }
          }
        })
      );

      const pngDataUrl = await toPng(element, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        skipFonts: true,
        width: 794,
        style: {
          width: '794px',
          maxWidth: '794px',
          minHeight: '1123px',
          padding: '28px',
          margin: '0',
          borderRadius: '0',
          boxShadow: 'none',
          border: 'none',
        },
      });

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Gagal memuatkan imej OPR'));
        img.src = pngDataUrl;
      });

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = 210;
      const pageH = 297;
      const ratio = img.width / img.height;

      let renderW = pageW;
      let renderH = renderW / ratio;
      if (renderH > pageH) {
        renderH = pageH;
        renderW = renderH * ratio;
      }
      const xOffset = (pageW - renderW) / 2;
      const yOffset = (pageH - renderH) / 2;

      pdf.addImage(pngDataUrl, 'PNG', xOffset, yOffset, renderW, renderH, undefined, 'FAST');
      pdf.save(fileName);
      setPdfStatusMsg('PDF berjaya dimuat turun!');
      setTimeout(() => setPdfStatusMsg(null), 3500);
    } catch (err) {
      console.warn('Menjana PDF menggunakan mod gantian berstruktur:', err);
      try {
        await generateStructuredFallbackPdf(fileName);
        setPdfStatusMsg('PDF berjaya dimuat turun!');
        setTimeout(() => setPdfStatusMsg(null), 3500);
      } catch (fallbackErr) {
        console.error('Ralat menjana PDF:', fallbackErr);
        setPdfStatusMsg('Gagal menjana PDF. Membuka dialog cetak...');
        window.print();
      }
    } finally {
      restoredSrcs.forEach(({ img, originalSrc }) => {
        img.setAttribute('src', originalSrc);
      });
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    setPdfStatusMsg('Membuka tetapan pencetak laptop...');
    setTimeout(() => setPdfStatusMsg(null), 3000);
    window.focus();
    window.print();
  };

  return (
    <div className="opr-modal-overlay fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      {/* Container Dialog */}
      <div className="opr-modal-dialog bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[96vh]">
        
        {/* Modal Toolbar (Disembunyikan ketika cetak) */}
        <div className="no-print bg-slate-900 text-white px-4 sm:px-6 py-3.5 flex items-center justify-between gap-2 border-b border-slate-800 shrink-0 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">
                Penjana OPR Automatik (One Page Report)
              </h3>
              <p className="text-[11px] text-slate-400">
                {pdfStatusMsg ? (
                  <span className="text-emerald-300 font-semibold">{pdfStatusMsg}</span>
                ) : (
                  'Format Rasmi Kokurikulum 2027 sedia cetak / muat turun PDF'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-600 transition-colors cursor-pointer disabled:opacity-50"
              title="Cetak terus menggunakan tetapan pencetak laptop"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-60"
              title="Jana dan muat turun laporan OPR dalam format PDF"
            >
              {isGeneratingPdf ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Menjana PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Muat Turun PDF</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Tutup Pratonton"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Paparan Dokumen A4 OPR */}
        <div className="opr-modal-scroll overflow-y-auto p-4 sm:p-8 bg-slate-100 flex justify-center">
          <div 
            ref={oprAreaRef}
            id="opr-print-area"
            className="bg-white w-full max-w-[210mm] min-h-[297mm] p-6 sm:p-8 rounded-lg shadow-md border border-slate-300 print:border-none print:shadow-none print:p-2 text-slate-900 flex flex-col justify-between"
            style={{ boxSizing: 'border-box' }}
          >
            {/* 1. KEPALA SURAT (HEADER KPM / SEKOLAH) */}
            <div>
              <div className="border-b-2 border-slate-900 pb-3 text-center relative">
                <div className="flex items-center justify-center gap-3">
                  {/* Logo Sekolah Rasmi */}
                  <div className="w-14 h-14 rounded-lg bg-white p-0.5 flex items-center justify-center border border-slate-300 shrink-0 overflow-hidden">
                    <img src={activeLogo} alt={`Logo ${schoolName}`} className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h4 className="text-[11px] uppercase tracking-widest font-bold text-slate-700">
                      KEMENTERIAN PENDIDIKAN MALAYSIA
                    </h4>
                    <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase">
                      {schoolName}
                    </h2>
                    <p className="text-[10px] font-semibold text-blue-800 tracking-wider uppercase">
                      UNIT KOKURIKULUM {systemSettings.sesiLabel || 'SESI PERSEKOLAHAN 2027'}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 inline-block bg-slate-900 text-white px-4 py-1 rounded text-xs font-black uppercase tracking-wider">
                  LAPORAN SATU MUKA SURAT / ONE PAGE REPORT (OPR)
                </div>
              </div>

              {/* 2. MAKLUMAT UTAMA AKTIVITI (JADUAL KEMAS) */}
              <div className="mt-4 border border-slate-800 text-[11px] leading-snug">
                <div className="grid grid-cols-12 border-b border-slate-800 bg-slate-100 font-bold">
                  <div className="col-span-3 p-1.5 border-r border-slate-800 uppercase text-slate-700">UNIT KOKURIKULUM</div>
                  <div className="col-span-5 p-1.5 border-r border-slate-800 text-blue-900 uppercase">{record.namaUnit}</div>
                  <div className="col-span-2 p-1.5 border-r border-slate-800 uppercase text-slate-700">KATEGORI</div>
                  <div className="col-span-2 p-1.5 text-slate-900 uppercase">{record.kategoriUnit}</div>
                </div>

                <div className="grid grid-cols-12 border-b border-slate-800">
                  <div className="col-span-3 p-1.5 border-r border-slate-800 font-bold uppercase text-slate-700 bg-slate-50">TAJUK AKTIVITI</div>
                  <div className="col-span-9 p-1.5 font-bold text-slate-900">{record.tajukAktiviti}</div>
                </div>

                <div className="grid grid-cols-12 border-b border-slate-800">
                  <div className="col-span-3 p-1.5 border-r border-slate-800 font-bold uppercase text-slate-700 bg-slate-50">TARIKH &amp; MASA</div>
                  <div className="col-span-5 p-1.5 border-r border-slate-800 space-y-0.5">
                    <div className="font-semibold text-slate-900">{formatTarikhMY(record.tarikh)}</div>
                    {(record.masaMula || record.masaTamat) && (
                      <div className="text-[10px] text-slate-700 leading-tight">
                        {record.masaMula && <div><strong>Sesi Petang:</strong> {record.masaMula}</div>}
                        {record.masaTamat && <div><strong>Sesi Pagi:</strong> {record.masaTamat}</div>}
                      </div>
                    )}
                  </div>
                  <div className="col-span-2 p-1.5 border-r border-slate-800 font-bold uppercase text-slate-700 bg-slate-50">PERINGKAT</div>
                  <div className="col-span-2 p-1.5 font-semibold text-indigo-900">{record.peringkat}</div>
                </div>

                <div className="grid grid-cols-12 border-b border-slate-800">
                  <div className="col-span-3 p-1.5 border-r border-slate-800 font-bold uppercase text-slate-700 bg-slate-50">TEMPAT</div>
                  <div className="col-span-5 p-1.5 border-r border-slate-800">{record.tempat}</div>
                  <div className="col-span-2 p-1.5 border-r border-slate-800 font-bold uppercase text-slate-700 bg-slate-50">JENIS REKOD</div>
                  <div className="col-span-2 p-1.5">{record.jenisRekod}</div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-3 p-1.5 border-r border-slate-800 font-bold uppercase text-slate-700 bg-slate-50">PENGLIBATAN</div>
                  <div className="col-span-9 p-1.5">
                    <strong>{record.sasaranPenglibatan.bilanganMuridHadir}</strong> daripada <strong>{record.sasaranPenglibatan.jumlahAhli}</strong> Murid ({record.sasaranPenglibatan.peratusKehadiran}% Kehadiran) | Guru Pembimbing: {record.sasaranPenglibatan.bilanganGuruHadir} Orang | Sasaran: {record.sasaranPenglibatan.kumpulanSasaran}
                  </div>
                </div>
              </div>

              {/* 3. OBJEKTIF & RINGKASAN AKTIVITI */}
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                {/* Objektif */}
                <div className="border border-slate-800 p-2.5 rounded-xs">
                  <h5 className="font-bold uppercase text-slate-900 border-b border-slate-300 pb-1 mb-1.5 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-blue-700" />
                    <span>Objektif Aktiviti</span>
                  </h5>
                  <ul className="space-y-1 list-disc list-inside text-slate-800">
                    {record.objektif.map((obj, i) => (
                      <li key={i} className="leading-snug">{obj}</li>
                    ))}
                  </ul>
                </div>

                {/* Pencapaian / Hasil */}
                <div className="border border-slate-800 p-2.5 rounded-xs bg-amber-50/40">
                  <h5 className="font-bold uppercase text-amber-950 border-b border-amber-300 pb-1 mb-1.5 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-amber-600" />
                    <span>Pencapaian / Hasil Impak</span>
                  </h5>
                  <p className="leading-snug text-slate-900 font-medium">
                    {record.pencapaian || 'Aktiviti berjaya mencapai matlamat perjumpaan dengan penglibatan aktif semua ahli.'}
                  </p>
                </div>
              </div>

              {/* 4. RINGKASAN AKTIVITI */}
              <div className="mt-3 border border-slate-800 p-2.5 text-[11px]">
                <h5 className="font-bold uppercase text-slate-900 border-b border-slate-300 pb-1 mb-1.5">
                  Ringkasan Pelaksanaan Aktiviti
                </h5>
                <p className="leading-relaxed text-slate-800 text-justify">
                  {record.ringkasanAktiviti}
                </p>
              </div>

              {/* 5. KOLAJ FOTO AKTIVITI (Sedia Cetak Pengganti Canva) */}
              <div className="mt-3 border border-slate-800 p-2 text-[11px]">
                <h5 className="font-bold uppercase text-slate-900 mb-1.5 text-center bg-slate-100 py-0.5 border border-slate-300">
                  DOKUMENTASI BERGAMBAR AKTIVITI
                </h5>

                {record.gambar && record.gambar.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-2 gap-2">
                    {record.gambar.slice(0, 4).map((g, idx) => {
                      const slotMatch = g.id?.match(/img-slot([1-4])-/);
                      const slotNum = slotMatch ? Number(slotMatch[1]) : idx + 1;
                      const sesiLabel = slotNum <= 2 ? 'Sesi Petang' : 'Sesi Pagi';
                      return (
                        <div key={g.id || idx} className="border border-slate-400 p-1 bg-white text-center flex flex-col">
                          <div className={`${record.gambar.length > 2 ? 'aspect-[16/9]' : 'aspect-[16/10]'} bg-slate-100 overflow-hidden rounded-xs flex items-center justify-center relative`}>
                            <img
                              src={g.url}
                              alt={g.kapsyen}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[8px] font-bold uppercase tracking-wide">
                              {sesiLabel}
                            </span>
                          </div>
                          <p className="text-[10px] font-medium text-slate-700 mt-1 line-clamp-1 italic">
                            {g.kapsyen || `Foto ${slotNum} Aktiviti`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 italic text-xs border border-dashed border-slate-300 rounded">
                    Tiada foto dimuat naik untuk aktiviti ini. (Sila kemaskini untuk paparan foto OPR)
                  </div>
                )}
              </div>
            </div>

            {/* 6. RUANGAN TANDATANGAN & PENGESAHAN RASMI */}
            <div className="mt-4 pt-4 border-t-2 border-slate-800 text-[11px]">
              <div className="grid grid-cols-2 gap-8">
                {/* Disediakan Oleh */}
                <div>
                  <p className="text-slate-600 uppercase font-semibold text-[10px]">Disediakan oleh:</p>
                  <div className="h-10"></div>
                  <p className="font-bold uppercase text-slate-900 border-b border-slate-400 pb-0.5 inline-block min-w-[180px]">
                    ({record.namaPelapor || 'Puan Noraini binti Yusof'})
                  </p>
                  <p className="text-[10px] text-slate-600 mt-0.5">
                    {record.jawatanPelapor || `Guru Penyelaras ${record.namaUnit}`}
                  </p>
                  <p className="text-[9px] text-slate-500">Tarikh: {formatTarikhMY(record.tarikh)}</p>
                </div>

                {/* Disahkan Oleh */}
                <div>
                  <p className="text-slate-600 uppercase font-semibold text-[10px]">Disemak / Disahkan oleh:</p>
                  <div className="h-10"></div>
                  <p className="font-bold uppercase text-slate-900 border-b border-slate-400 pb-0.5 inline-block min-w-[180px]">
                    ({systemSettings.namaPkKokurikulum || DEFAULT_SYSTEM_SETTINGS.namaPkKokurikulum})
                  </p>
                  <p className="text-[10px] text-slate-600 mt-0.5">
                    Penolong Kanan Kokurikulum, {schoolName}
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
