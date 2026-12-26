'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Plus, Search, Users } from 'lucide-react';
import { Input, Select } from '@/components/ui/input';
import { PillTabs } from '@/components/ui/tabs';
import { Pagination } from '@/components/ui/pagination';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { Card, CardContent } from '@/components/ui/card';
import { MemberCard } from './MemberCard';
import { getDue, isPtMember } from '@/lib/utils';

const MEMBERS_PAGE_SIZE = 8;

export function MembersView({
  members,
  trainers,
  onNewMember,
  onPay,
  onRenew,
  onEdit,
  onDeleteMember,
  onReceipt,
  onIncrementSession
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [page, setPage] = useState(1);

  const trainerMap = useMemo(
    () => Object.fromEntries(trainers.map((t) => [t.id, t.name])),
    [trainers]
  );

  const counts = useMemo(
    () => ({
      all: members.length,
      Gym: members.filter((m) => !isPtMember(m)).length,
      PT: members.filter(isPtMember).length,
      due: members.filter((m) => getDue(m) > 0).length,
      paid: members.filter((m) => getDue(m) <= 0).length
    }),
    [members]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members
      .filter((m) => {
        const matchesQuery =
          !q ||
          `${m.name} ${m.mob} ${m.emergencyContact || ''} ${m.address || ''}`
            .toLowerCase()
            .includes(q);
        const due = getDue(m);
        const matchesFilter =
          filter === 'all' ||
          (filter === 'due'
            ? due > 0
            : filter === 'PT'
              ? isPtMember(m)
              : !isPtMember(m));
        const matchesPayment =
          paymentFilter === 'all' ||
          (paymentFilter === 'paid' ? due <= 0 : due > 0);
        return matchesQuery && matchesFilter && matchesPayment;
      })
      .slice()
      .reverse();
  }, [members, query, filter, paymentFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, filter, paymentFilter]);

  useEffect(() => {
    const maxPages = Math.max(1, Math.ceil(filtered.length / MEMBERS_PAGE_SIZE));
    if (page > maxPages) setPage(maxPages);
  }, [filtered.length, page]);

  const paged = useMemo(
    () => filtered.slice((page - 1) * MEMBERS_PAGE_SIZE, page * MEMBERS_PAGE_SIZE),
    [filtered, page]
  );

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate font-display text-xl font-bold uppercase tracking-wide">
            Members & PT
          </h2>
          <p className="text-xs text-muted-foreground">Total {members.length} records</p>
        </div>
        <MovingBorderButton onClick={onNewMember}>
          <Plus className="h-4 w-4 shrink-0" />
          <span>New Member</span>
        </MovingBorderButton>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, mobile, or address..."
              className="pl-10"
            />
          </div>

          <Select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label="Filter by payment status"
            className="h-11 w-[134px] shrink-0 rounded-xl bg-card px-2.5 pr-6 text-xs font-semibold sm:w-[152px]"
          >
            <option value="all">All ({counts.all})</option>
            <option value="paid">Full Paid ({counts.paid})</option>
            <option value="pending">Pending ({counts.due})</option>
          </Select>
        </div>

        <PillTabs
          layoutId="member-filter"
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'Gym', label: 'Gym', count: counts.Gym },
            { value: 'PT', label: 'PT', count: counts.PT },
            { value: 'due', label: 'Due', count: counts.due }
          ]}
        />
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <Users className="h-8 w-8 text-muted-foreground/60" />
            <p className="text-sm font-semibold">No members found</p>
            <p className="text-xs text-muted-foreground">Tap the button above to add a new member.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {paged.map((member, idx) => (
                <MemberCard
                  key={member.id}
                  member={member}
                  trainerName={trainerMap[member.tr] || ''}
                  onPay={onPay}
                  onRenew={onRenew}
                  onEdit={onEdit}
                  onDelete={onDeleteMember}
                  onReceipt={onReceipt}
                  onIncrementSession={onIncrementSession}
                  index={idx}
                />
              ))}
            </AnimatePresence>
          </div>
          <Pagination
            page={page}
            totalItems={filtered.length}
            pageSize={MEMBERS_PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
