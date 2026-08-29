import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PengaturanSistem } from '../types';
import { GARUDA_LOGO_BASE64 } from './pdfLogos';

export interface PDFExportOptions {
  title: string;
  metadataStr: string;
  headers: string[][];
  rows: any[][];
  settings?: PengaturanSistem;
  filename: string;
  signatureLocation?: string;
  signatureRole?: string;
  signatureTitle?: string;
  signatureName?: string;
  signatureNip?: string;
  columnStyles?: any;
}

export const generateOfficialPDF = (options: PDFExportOptions) => {
  const { title, metadataStr, headers, rows, settings, filename, columnStyles } = options;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // 1. Kop Surat
  if (GARUDA_LOGO_BASE64) {
    doc.addImage(GARUDA_LOGO_BASE64, 'PNG', 14, 8, 16, 16);
  }
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text((settings?.nama_instansi || 'PEMERINTAH KABUPATEN BIREUEN').toUpperCase(), pageWidth / 2, 12, { align: 'center' });
  
  doc.setFontSize(14);
  doc.text((settings?.sub_instansi || 'DINAS SOSIAL KABUPATEN BIREUEN').toUpperCase(), pageWidth / 2, 17, { align: 'center' });
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(settings?.alamat || 'Jl. Mayjen T. Hamzah Bendahara No. 12, Kota Juang, Bireuen, Aceh (Kode Pos 24261)', pageWidth / 2, 22, { align: 'center' });
  
  // Double Line
  doc.setLineWidth(0.8);
  doc.line(14, 25, pageWidth - 14, 25);
  doc.setLineWidth(0.3);
  doc.line(14, 26, pageWidth - 14, 26);

  // 2. Title & Metadata
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(title.toUpperCase(), pageWidth / 2, 33, { align: 'center' });
  
  if (metadataStr) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(metadataStr, pageWidth / 2, 38, { align: 'center' });
  }

  // 3. Table
  autoTable(doc, {
    startY: metadataStr ? 43 : 38,
    head: headers,
    body: rows,
    theme: 'grid',
    styles: { 
      fontSize: 8.5,
      cellPadding: 2.5,
      overflow: 'linebreak',
      valign: 'middle'
    },
    headStyles: { 
      fillColor: [30, 41, 59], // Slate 800 - Professional formal color
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center'
    },
    columnStyles: columnStyles || {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'center', cellWidth: 32, font: 'courier' },
      2: { halign: 'center', cellWidth: 32, font: 'courier' }
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    didDrawPage: (data) => {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      const str = `Halaman ${doc.getNumberOfPages()} - Sistem Informasi Bantuan Sosial (SI-BANSOS) | Dicetak pada ${new Date().toLocaleString('id-ID')}`;
      doc.text(str, 14, pageHeight - 8);
    }
  });

  // 4. Signature
  const finalY = (doc as any).lastAutoTable.finalY + 12;
  const signatureY = finalY + 40 > pageHeight ? 20 : finalY;
  if (finalY + 40 > pageHeight) {
    doc.addPage();
  }

  const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const signX = pageWidth - 50;
  
  const loc = options.signatureLocation || 'Bireuen';
  const role = options.signatureRole || (settings?.jabatan_kepala_dinas || 'Kepala Dinas Sosial');
  const sigTitle = options.signatureTitle || 'Kabupaten Bireuen';
  const name = options.signatureName || (settings?.nama_kepala_dinas || 'Dr. Alfian');
  const nip = options.signatureNip || (settings?.nip_kepala_dinas ? `NIP. ${settings.nip_kepala_dinas}` : '');

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`${loc}, ${dateStr}`, signX, signatureY, { align: 'center' });
  doc.text(role, signX, signatureY + 5, { align: 'center' });
  if (sigTitle) {
    doc.text(sigTitle, signX, signatureY + 10, { align: 'center' });
  }
  
  doc.setFont('helvetica', 'bold');
  doc.text(name, signX, signatureY + 30, { align: 'center' });
  
  if (nip) {
    doc.setFont('helvetica', 'normal');
    doc.text(nip, signX, signatureY + 35, { align: 'center' });
  }

  doc.save(filename);
};
