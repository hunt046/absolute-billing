'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, MessageCircle, Printer, Share2 } from 'lucide-react';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { DEFAULT_CLUB } from '@/lib/club-constants';
import { formatMemberPackageLabel } from '@/lib/promo-offers';
import {
  buildWhatsAppUrl,
  formatDate,
  formatMoney,
  getDue,
  getPaid,
  today
} from '@/lib/utils';
import {
  downloadReceiptPdf,
  generateReceiptPng,
  getReceiptNumber,
  shareReceiptToWhatsApp,
  triggerBlobDownload
} from '@/lib/receipt';

function ReceiptDocument({ member, trainerName, club = DEFAULT_CLUB }) {
  const paid = getPaid(member);
  const due = getDue(member);
  const isPaid = due <= 0;
  const pays = Array.isArray(member?.pays) ? member.pays : [];

  return (
    <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white text-slate-900 shadow-sm">
      {/* Blue Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-blue-900 via-blue-700 to-blue-600 px-4 py-4 text-white">
        <div className="flex items-center gap-3">
          <img
            src={club?.logoUrl || '/logo.jpg'}
            alt={`${club?.name || DEFAULT_CLUB.name} Logo`}
            className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white/40"
          />
          <div>
            <h3 className="font-display text-xl font-extrabold uppercase leading-none tracking-wider">
              {club?.name || DEFAULT_CLUB.name}
            </h3>
            <p className="mt-1 text-[11px] font-semibold tracking-wider text-blue-100">
              {club?.phone ? `OFFICIAL RECEIPT · ${club.phone}` : 'OFFICIAL BILLING RECEIPT'}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-blue-100/90">
              {getReceiptNumber(member, club)} · {formatDate(today())}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white ${
            isPaid ? 'bg-emerald-500' : 'bg-red-500'
          }`}
        >
          {isPaid ? 'Paid in Full' : 'Balance Due'}
        </span>
      </div>

      {/* Body */}
      <div className="space-y-4 p-4">
        {/* Member & Package Info */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Member Details</p>
            <p className="mt-0.5 text-base font-bold text-slate-900">{member.name}</p>
            <p className="text-xs text-slate-600">{member.mob ? `Mob: ${member.mob}` : 'Mob: —'}</p>
            {member.address && (
              <p className="mt-0.5 text-[11px] text-slate-600">{member.address}</p>
            )}
            {member.type === 'PT' && (
              <p className="mt-1 inline-block rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
                Allocated Trainer: {trainerName || 'Not Assigned'}
              </p>
            )}
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Membership & Validity
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              {member.type === 'PT' ? 'Personal Training' : 'Gym Membership'} · {formatMemberPackageLabel(member, 'short')}
            </p>
            <p className="text-xs text-slate-600">
              {formatDate(member.start)} → {formatDate(member.end)}
            </p>
            {member?.offer?.title && (
              <p className="mt-0.5 text-[11px] font-semibold text-blue-700">
                Offer: {member.offer.title}
                {member.offer.kind === 'attendance_cashback'
                  ? ` (${(member.offer.attendedDates || []).length}/${member.offer.targetDays}d)`
                  : ''}
              </p>
            )}
            {member.type === 'PT' && Number(member.sessionsTotal) > 0 && (
              <p className="mt-0.5 text-xs font-semibold text-blue-700">
                Sessions: {member.sessionsDone || 0} / {member.sessionsTotal}
              </p>
            )}
          </div>
        </div>

        {/* 3-Col Totals */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 [&>*]:min-w-0">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-2.5">
            <p className="text-[10px] font-bold uppercase text-slate-500">Total Fee</p>
            <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-slate-900 sm:text-sm">{formatMoney(member.fee)}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2 sm:p-2.5">
            <p className="text-[10px] font-bold uppercase text-emerald-700">Paid</p>
            <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-emerald-700 sm:text-sm">{formatMoney(paid)}</p>
          </div>
          <div
            className={`rounded-xl border p-2 sm:p-2.5 ${
              isPaid ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'
            }`}
          >
            <p className={`text-[10px] font-bold uppercase ${isPaid ? 'text-emerald-700' : 'text-red-600'}`}>
              Due
            </p>
            <p
              className={`mt-0.5 truncate font-mono text-xs font-extrabold sm:text-sm ${
                isPaid ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {formatMoney(due)}
            </p>
          </div>
        </div>

        {/* Payment Table */}
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Payment Breakdown
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-blue-50 text-left text-[10px] font-bold uppercase text-blue-900">
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Mode</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {pays.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-3 text-center text-slate-500">
                      No payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  pays.map((p, idx) => (
                    <tr key={p.id || idx} className="border-t border-slate-100 even:bg-slate-50/60">
                      <td className="px-3 py-2 font-mono text-slate-700">{formatDate(p.d)}</td>
                      <td className="px-3 py-2 font-medium text-slate-700">{p.mode || 'Cash'}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-emerald-700">
                        {formatMoney(p.a)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-1 border-t border-slate-200 pt-2.5 text-[11px] text-slate-500">
          <span>Thank you for training with us!</span>
          <span className="font-semibold text-blue-700">Official Digital Bill</span>
        </div>
      </div>
    </div>
  );
}

export function ReceiptSheet({ open, member, trainerName, club = DEFAULT_CLUB, onClose, onNotify }) {
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!member) return null;

  const waUrl = buildWhatsAppUrl(member, trainerName, club?.name);

  const handleShareWhatsApp = async () => {
    setBusy(true);
    try {
      const result = await shareReceiptToWhatsApp(member, trainerName, club);
      if (result.method === 'shared') {
        onNotify?.('Printed bill image shared to WhatsApp.');
      } else if (result.method === 'downloaded') {
        onNotify?.(
          result.hasWhatsApp
            ? 'Bill PNG downloaded and WhatsApp opened — attach the image in chat.'
            : 'Bill PNG downloaded.'
        );
      }
    } catch {
      onNotify?.('Failed to generate bill image.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPng = async () => {
    setBusy(true);
    try {
      const { blob, fileName } = await generateReceiptPng(member, trainerName, club);
      triggerBlobDownload(blob, fileName);
      onNotify?.('Printed bill PNG downloaded.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    setBusy(true);
    try {
      await downloadReceiptPdf(member, trainerName, club);
      onNotify?.('PDF bill downloaded.');
    } catch {
      onNotify?.('Failed to generate PDF bill.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title="Printed Bill & Receipt"
        subtitle={`${member.name} · ${getReceiptNumber(member, club)}`}
      >
        <div className="space-y-4">
          <ReceiptDocument member={member} trainerName={trainerName} club={club} />

          {/* Primary WhatsApp Image Share */}
          <MovingBorderButton
            onClick={handleShareWhatsApp}
            containerClassName="w-full"
            className="h-11 w-full text-xs sm:text-sm"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>{busy ? 'Generating Bill...' : 'Send Printed Bill on WhatsApp'}</span>
          </MovingBorderButton>

          {/* Direct 1-Click PDF, PNG, Print & Text */}
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="secondary" className="w-full" onClick={handleDownloadPdf} disabled={busy}>
              <Download className="h-3.5 w-3.5 shrink-0" />
              Download PDF
            </Button>
            <Button size="sm" variant="outline" className="w-full" onClick={handleDownloadPng} disabled={busy}>
              <Download className="h-3.5 w-3.5 shrink-0" />
              Save PNG
            </Button>
            <Button
              size="sm"
              variant="outline"
              className={`w-full ${!waUrl ? 'col-span-2' : ''}`}
              onClick={handlePrint}
            >
              <Printer className="h-3.5 w-3.5 shrink-0" />
              Print
            </Button>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500 hover:text-white active:scale-95 dark:text-emerald-400"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                Text Bill
              </a>
            )}
          </div>

          <p className="text-center text-[11px] text-muted-foreground">
            On mobile, Share attaches the PNG bill directly in WhatsApp. On desktop, the PNG downloads and opens WhatsApp chat.
          </p>
        </div>
      </Sheet>

      {mounted &&
        open &&
        createPortal(
          <div id="afc-print-receipt">
            <ReceiptDocument member={member} trainerName={trainerName} club={club} />
          </div>,
          document.body
        )}
    </>
  );
}
