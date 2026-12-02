import { jsPDF } from 'jspdf';
import { formatDateOnly, formatDateTimeIST, formatINR } from './format';

/**
 * Generate and download a TripNova booking confirmation slip PDF from API 13 data.
 */
export function generateBookingSlipPdf(booking, payment) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Diagonal DEMO watermark
  doc.saveGraphicsState();
  doc.setTextColor(235, 240, 247);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(58);
  doc.text('DEMO SLIP', pageWidth / 2, pageHeight / 2, {
    align: 'center',
    angle: 35,
  });
  if (booking.status === 'cancelled') {
    doc.setTextColor(253, 224, 228);
    doc.setFontSize(46);
    doc.text('CANCELLED', pageWidth / 2, pageHeight / 2 + 75, {
      align: 'center',
      angle: 35,
    });
  }
  doc.restoreGraphicsState();

  // Top Header Bar (Midnight Obsidian + Ocean Teal accent strip)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 82, pageWidth, 5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('TripNova', 42, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Tour & Travel Management • Simulated Demo Booking Slip', 42, 58);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(booking.bookingCode || '', pageWidth - 42, 38, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Status: ${String(booking.status || '').toUpperCase()}  |  Revision #${booking.revision ?? 1}`,
    pageWidth - 42,
    58,
    { align: 'right' }
  );

  let y = 118;

  // Cancelled Notice Banner if applicable
  if (booking.status === 'cancelled') {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(244, 63, 94);
    doc.roundedRect(42, y - 14, pageWidth - 84, 30, 4, 4, 'FD');
    doc.setTextColor(185, 28, 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('THIS BOOKING HAS BEEN CANCELLED (DEMO REFUND APPLIED)', pageWidth / 2, y + 5, {
      align: 'center',
    });
    y += 38;
  }

  const sectionHeading = (title) => {
    doc.setTextColor(15, 118, 110);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(title, 42, y);
    doc.setDrawColor(226, 232, 240);
    doc.line(42, y + 5, pageWidth - 42, y + 5);
    y += 22;
  };

  const row = (label, value) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(75, 91, 115);
    doc.text(label, 42, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(16, 32, 58);
    doc.text(String(value ?? '—'), 185, y);
    y += 18;
  };

  const snap = booking.packageSnapshot || {};
  sectionHeading('Tour Snapshot & Schedule');
  row('Package Title', snap.title || '—');
  row('Destination', snap.destinationName || '—');
  row('Transport Vehicle', snap.vehicleName || '—');
  row('Duration', `${snap.nights ?? 0} Nights / ${snap.days ?? 1} Days`);
  row('Travel Date', formatDateOnly(booking.travelDate));
  row('Pickup Point', booking.pickupPoint || '—');
  row('Booking Status', String(booking.status || '').toUpperCase());
  row('Booking Revision', `#${booking.revision ?? 1}`);

  y += 10;
  sectionHeading('Primary Contact');
  row('Contact Name', booking.contactName);
  row('Contact Email', booking.contactEmail);
  row('Contact Phone', booking.contactPhone);

  y += 10;
  sectionHeading(`Travellers (${(booking.travellers || []).length})`);
  (booking.travellers || []).forEach((t, idx) => {
    row(`Traveller ${idx + 1}`, `${t.name} (Age ${t.age})`);
  });

  y += 10;
  sectionHeading('Demo Payment Details');
  row('Unit Price', formatINR(booking.unitPricePaise));
  row('Total Amount', formatINR(booking.totalPaise));
  if (payment) {
    row('Payment Method', String(payment.method || '').toUpperCase());
    row('Payment Status', String(payment.status || '').toUpperCase());
    row('Demo Reference', payment.reference);
    row('Paid At', formatDateTimeIST(payment.paidAt));
    if (payment.refundedAt) {
      row('Refunded At', formatDateTimeIST(payment.refundedAt));
    }
  } else {
    row('Payment Status', 'UNAVAILABLE');
  }

  // Footer
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'DEMO WATERMARK: Simulated academic payment receipt. Not valid for commercial travel.',
    pageWidth / 2,
    pageHeight - 34,
    { align: 'center' }
  );

  doc.save(`TripNova-${booking.bookingCode || 'booking'}.pdf`);
}
