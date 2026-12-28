'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Cake,
  CalendarClock,
  ClipboardList,
  Edit3,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Plus,
  Search,
  UserCheck,
  UserPlus
} from 'lucide-react';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDeleteButton } from '@/components/ui/confirm-button';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { PillTabs } from '@/components/ui/tabs';
import { formatDate, formatDuration, formatMoney, today } from '@/lib/utils';

const INQUIRIES_PAGE_SIZE = 8;

function buildInquiryWhatsAppUrl(inq, clubName = 'Absolute Fitness Club') {
  const digits = String(inq.mob || '').replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) return null;
  const startText = inq.expectedStartDate ? ` on ${formatDate(inq.expectedStartDate)}` : '';
  const pkg = inq.interestedType === 'PT' ? 'Personal Training (PT)' : 'Gym';
  const msg = `Hi ${inq.name}, following up on your ${pkg} inquiry at ${clubName}${startText}. Let us know if you'd like to activate your membership!`;
  return `https://wa.me/91${digits}?text=${encodeURIComponent(msg)}`;
}

function InquiryCard({ inquiry, trainerName, clubName, onConvert, onEdit, onDelete, index = 0 }) {
  const nowIso = today();
  const status = inquiry.status || 'open';
  const isConverted = status === 'converted';
  const startIso = inquiry.expectedStartDate || '';
  const isToday = !isConverted && status === 'open' && startIso === nowIso;
  const isFollowUp = !isConverted && status === 'open' && startIso && startIso < nowIso;

  const statusBadge = isConverted ? (
    <Badge variant="success">Converted</Badge>
  ) : status === 'closed' ? (
    <Badge variant="outline">Closed</Badge>
  ) : isToday ? (
    <Badge variant="warning">Starts Today</Badge>
  ) : isFollowUp ? (
    <Badge variant="destructive">Follow Up</Badge>
  ) : (
    <Badge variant="brand">Scheduled</Badge>
  );

  const waUrl = buildInquiryWhatsAppUrl(inquiry, clubName);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.18) }}
      className="h-full"
    >
      <Card className="flex h-full flex-col overflow-hidden border-border/90 transition-[border-color,box-shadow] hover:border-primary/35 hover:shadow-md">
        <CardContent className="flex flex-1 flex-col p-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h4 className="truncate text-base font-bold tracking-tight text-foreground">
                  {inquiry.name}
                </h4>
                <Badge variant={inquiry.interestedType === 'PT' ? 'brand' : 'outline'}>
                  Inquiry · {inquiry.interestedType === 'PT' ? 'PT' : 'Gym'} · {formatDuration(inquiry.months, 'short')}
                </Badge>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                {inquiry.mob && (
                  <a href={`tel:${inquiry.mob}`} className="inline-flex items-center gap-1 hover:text-primary">
                    <Phone className="h-3 w-3" />
                    {inquiry.mob}
                  </a>
                )}
                {inquiry.interestedType === 'PT' && trainerName && (
                  <span className="font-semibold text-primary">Preferred Trainer: {trainerName}</span>
                )}
              </div>
            </div>
            <div className="shrink-0">{statusBadge}</div>
          </div>

          {/* Expected Join Date & Quoted Fee */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/70 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                Expected Join:{' '}
                <b className={isFollowUp ? 'text-red-500' : 'text-foreground'}>
                  {startIso ? formatDate(startIso) : 'Not set'}
                </b>
              </span>
            </span>
            {Number(inquiry.quotedFee) > 0 && (
              <span className="font-mono text-xs font-bold text-foreground">
                Quoted {formatMoney(inquiry.quotedFee)}
              </span>
            )}
          </div>

          {/* Personal Details & Notes */}
          {(inquiry.dob || inquiry.emergencyContact || inquiry.address || inquiry.notes) && (
            <div className="mt-2.5 space-y-1 rounded-xl border border-border/70 bg-background/60 px-3 py-2 text-[11px] text-muted-foreground">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {inquiry.dob && (
                  <span className="inline-flex items-center gap-1">
                    <Cake className="h-3 w-3 shrink-0 text-primary" />
                    DOB: <b className="font-mono text-foreground">{formatDate(inquiry.dob)}</b>
                  </span>
                )}
                {inquiry.emergencyContact && (
                  <span className="inline-flex items-center gap-1">
                    <PhoneCall className="h-3 w-3 shrink-0 text-red-500" />
                    Emergency: <b className="text-foreground">{inquiry.emergencyContact}</b>
                  </span>
                )}
              </div>
              {inquiry.address && (
                <p className="flex items-start gap-1">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                  <span className="break-words">{inquiry.address}</span>
                </p>
              )}
              {inquiry.notes && (
                <p className="flex items-start gap-1 pt-0.5 text-foreground/85">
                  <ClipboardList className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                  <span className="break-words">{inquiry.notes}</span>
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="mt-auto pt-3.5 space-y-2">
            {!isConverted ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  size="sm"
                  className={`w-full ${!waUrl ? 'sm:col-span-2' : ''}`}
                  onClick={() => onConvert(inquiry)}
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" />
                  Convert to Member
                </Button>
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-500 hover:text-white active:scale-95 dark:text-emerald-400"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    WhatsApp Follow-up
                  </a>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5" />
                  Moved to Ongoing Members
                </span>
                {inquiry.convertedAt && (
                  <span className="font-mono text-[10px] opacity-80">
                    {formatDate(inquiry.convertedAt.slice(0, 10))}
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {!isConverted && (
                <Button size="sm" variant="outline" className="w-full" onClick={() => onEdit(inquiry)}>
                  <Edit3 className="h-3.5 w-3.5 shrink-0" />
                  Edit
                </Button>
              )}
              <ConfirmDeleteButton
                className={`w-full ${isConverted ? 'col-span-2' : ''}`}
                onConfirm={() => onDelete(inquiry.id)}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function InquiriesView({
  inquiries,
  trainers,
  clubName,
  onBack,
  onNewInquiry,
  onConvert,
  onEdit,
  onDelete
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('open');
  const [page, setPage] = useState(1);

  const nowIso = today();

  const trainerMap = useMemo(
    () => Object.fromEntries(trainers.map((t) => [t.id, t.name])),
    [trainers]
  );

  const counts = useMemo(
    () => ({
      open: inquiries.filter((q) => (q.status || 'open') === 'open').length,
      due: inquiries.filter(
        (q) => (q.status || 'open') === 'open' && q.expectedStartDate && q.expectedStartDate <= nowIso
      ).length,
      converted: inquiries.filter((q) => q.status === 'converted').length,
      all: inquiries.length
    }),
    [inquiries, nowIso]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inquiries
      .filter((item) => {
        const matchesQuery =
          !q ||
          `${item.name} ${item.mob} ${item.address || ''} ${item.notes || ''}`
            .toLowerCase()
            .includes(q);
        const status = item.status || 'open';
        const matchesFilter =
          filter === 'all' ||
          (filter === 'open'
            ? status === 'open'
            : filter === 'due'
              ? status === 'open' && item.expectedStartDate && item.expectedStartDate <= nowIso
              : status === 'converted');
        return matchesQuery && matchesFilter;
      })
      .slice()
      .reverse();
  }, [inquiries, query, filter, nowIso]);

  useEffect(() => {
    setPage(1);
  }, [query, filter]);

  useEffect(() => {
    const maxPages = Math.max(1, Math.ceil(filtered.length / INQUIRIES_PAGE_SIZE));
    if (page > maxPages) setPage(maxPages);
  }, [filtered.length, page]);

  const paged = useMemo(
    () => filtered.slice((page - 1) * INQUIRIES_PAGE_SIZE, page * INQUIRIES_PAGE_SIZE),
    [filtered, page]
  );

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-muted-foreground hover:text-primary active:scale-95"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-bold uppercase tracking-wide">
              Inquiries & Follow-ups
            </h2>
            <p className="text-xs text-muted-foreground">
              {counts.open} open · {counts.converted} converted
            </p>
          </div>
        </div>
        <MovingBorderButton onClick={onNewInquiry}>
          <Plus className="h-4 w-4 shrink-0" />
          <span>New Inquiry</span>
        </MovingBorderButton>
      </div>

      {/* Search & Status Tabs */}
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-center">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, mobile, notes..."
            className="pl-10"
          />
        </div>

        <PillTabs
          layoutId="inquiry-filter"
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'open', label: 'Open', count: counts.open },
            { value: 'due', label: 'Today', count: counts.due },
            { value: 'converted', label: 'Joined', count: counts.converted },
            { value: 'all', label: 'All', count: counts.all }
          ]}
        />
      </div>

      {/* Inquiry Cards */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <ClipboardList className="h-8 w-8 text-muted-foreground/60" />
            <p className="text-sm font-semibold">No inquiries found</p>
            <p className="text-xs text-muted-foreground">
              Click New Inquiry above or choose Package Type: Inquiry inside New Member.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {paged.map((item, idx) => (
                <InquiryCard
                  key={item.id}
                  inquiry={item}
                  trainerName={trainerMap[item.tr] || ''}
                  clubName={clubName}
                  onConvert={onConvert}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  index={idx}
                />
              ))}
            </AnimatePresence>
          </div>
          <Pagination
            page={page}
            totalItems={filtered.length}
            pageSize={INQUIRIES_PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
