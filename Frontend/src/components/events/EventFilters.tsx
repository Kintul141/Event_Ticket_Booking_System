// Search and multi-criteria filter panel with a collapsible drawer on mobile screens.
import { useState } from 'react';
import { Filter, RotateCcw, Search, X } from 'lucide-react';
import { Button, Input, Select } from '../ui';
import { EVENT_CATEGORIES, type EventCategory, type EventSearchParams } from '../../types/event';

export interface EventFiltersProps {
  filters: EventSearchParams;
  activeFilterCount: number;
  onChange: (next: EventSearchParams) => void;
  onReset: () => void;
}

const CATEGORY_OPTIONS = EVENT_CATEGORIES.map((cat) => ({
  value: cat,
  label: cat.charAt(0).toUpperCase() + cat.slice(1),
}));

export function EventFilters({
  filters,
  activeFilterCount,
  onChange,
  onReset,
}: EventFiltersProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const updateField = <K extends keyof EventSearchParams>(
    key: K,
    value: EventSearchParams[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const filterFields = (
    <div className="space-y-4">
      <Input
        label="Search Event"
        type="search"
        placeholder="e.g. Rock, Tech Summit..."
        value={filters.name || ''}
        onChange={(e) => updateField('name', e.target.value)}
      />

      <Input
        label="Venue"
        type="text"
        placeholder="e.g. Stadium, Grand Hall..."
        value={filters.venue || ''}
        onChange={(e) => updateField('venue', e.target.value)}
      />

      <Select
        label="Category"
        placeholder="All Categories"
        options={CATEGORY_OPTIONS}
        value={filters.category || ''}
        onChange={(e) => updateField('category', e.target.value as EventCategory | '')}
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="From Date"
          type="date"
          value={filters.startDate || ''}
          onChange={(e) => updateField('startDate', e.target.value)}
        />
        <Input
          label="To Date"
          type="date"
          value={filters.endDate || ''}
          onChange={(e) => updateField('endDate', e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Min Price (₹)"
          type="number"
          min={0}
          placeholder="0"
          value={filters.minPrice ?? ''}
          onChange={(e) => updateField('minPrice', e.target.value)}
        />
        <Input
          label="Max Price (₹)"
          type="number"
          min={0}
          placeholder="5000"
          value={filters.maxPrice ?? ''}
          onChange={(e) => updateField('maxPrice', e.target.value)}
        />
      </div>

      {activeFilterCount > 0 && (
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={onReset}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Clear Filters ({activeFilterCount})
        </Button>
      )}
    </div>
  );

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Quick search events"
            placeholder="Search events by name..."
            value={filters.name || ''}
            onChange={(e) => updateField('name', e.target.value)}
            className="w-full rounded-xl border border-violet-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          />
        </div>
        <Button
          variant="secondary"
          onClick={() => setMobileDrawerOpen(true)}
          aria-expanded={mobileDrawerOpen}
        >
          <Filter className="h-4 w-4 text-violet-600" aria-hidden="true" />
          Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-violet-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </div>

      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Event filters"
            className="flex h-full w-full max-w-xs flex-col overflow-y-auto bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">Filter Events</h2>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {filterFields}
            <div className="mt-6">
              <Button className="w-full" onClick={() => setMobileDrawerOpen(false)}>
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}

      <aside className="hidden rounded-2xl border border-violet-100 bg-white p-5 shadow-sm lg:block">
        <div className="mb-4 flex items-center justify-between border-b border-violet-100/70 pb-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Filter className="h-4 w-4 text-violet-600" aria-hidden="true" />
            Search & Filters
          </h2>
        </div>
        {filterFields}
      </aside>
    </>
  );
}
