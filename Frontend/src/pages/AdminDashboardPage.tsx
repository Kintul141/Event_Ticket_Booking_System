// Single-page Admin event inventory dashboard in white shades with KPI stats and event CRUD cards.
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Filter,
  Layers,
  MapPin,
  Pencil,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { eventsApi } from '../api/eventsApi';
import { AddSeatsModal } from '../components/admin/AddSeatsModal';
import { EventFormModal } from '../components/admin/EventFormModal';
import { AtmosphericBackdrop } from '../components/layout/AtmosphericBackdrop';
import { Badge, Button, ConfirmDialog, EmptyState, Skeleton } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../types/api';
import { EVENT_CATEGORIES, type EventItem } from '../types/event';
import { formatDateTime, formatINR, isEventPast } from '../utils/formatters';

const LOW_SEAT_THRESHOLD = 15;
type AdminStatusFilter = '' | 'open' | 'low' | 'full' | 'started';

function getEventStatus(event: EventItem): Exclude<AdminStatusFilter, ''> {
  if (isEventPast(event.dateTime)) return 'started';
  if (event.seatsAvailable === 0) return 'full';
  if (event.seatsAvailable <= LOW_SEAT_THRESHOLD) return 'low';
  return 'open';
}

export function AdminDashboardPage() {
  const toast = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await eventsApi.listEvents(true);
      setEvents(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const stats = useMemo(() => {
    let open = 0;
    let low = 0;
    let full = 0;

    for (const event of events) {
      const status = getEventStatus(event);
      if (status === 'open') open += 1;
      else if (status === 'low') low += 1;
      else if (status === 'full') full += 1;
    }

    return {
      total: events.length,
      open,
      low,
      full,
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return events.filter((event) => {
      if (categoryFilter && event.category !== categoryFilter) return false;
      if (statusFilter && getEventStatus(event) !== statusFilter) return false;
      if (query) {
        const matchesName = event.name.toLowerCase().includes(query);
        const matchesVenue = event.venue.toLowerCase().includes(query);
        const matchesCode = event.eventCode.toLowerCase().includes(query);
        if (!matchesName && !matchesVenue && !matchesCode) return false;
      }
      return true;
    });
  }, [events, searchTerm, categoryFilter, statusFilter]);

  const hasInlineFilters = Boolean(searchTerm.trim() || categoryFilter || statusFilter);

  const clearInlineFilters = () => {
    setSearchTerm('');
    setCategoryFilter('');
    setStatusFilter('');
  };

  const handleSaved = (savedEvent: EventItem, isEditing: boolean) => {
    setEvents((prev) =>
      isEditing
        ? prev.map((ev) => (ev._id === savedEvent._id ? savedEvent : ev))
        : [savedEvent, ...prev]
    );
  };

  const handleSeatsAdded = (updatedEvent: EventItem) => {
    setEvents((prev) =>
      prev.map((ev) => (ev._id === updatedEvent._id ? updatedEvent : ev))
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setIsDeleting(true);
    try {
      const result = await eventsApi.deleteEvent(deletingEvent._id);
      setEvents((prev) => prev.filter((ev) => ev._id !== deletingEvent._id));
      toast.success(
        result.affectedBookingsCount && result.affectedBookingsCount > 0
          ? result.message
          : `Deleted event "${deletingEvent.name}".`
      );
      setDeletingEvent(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete event'));
    } finally {
      setIsDeleting(false);
    }
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const openEditModal = (event: EventItem) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  return (
    <div className="min-h-full bg-slate-50/70">
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white text-slate-900">
        <AtmosphericBackdrop variant="white" imageOpacityClass="opacity-10" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="animate-fade-in-up">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100/90 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />
              Admin Event Management
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600 sm:text-base">
              Manage event listings, ticket pricing, and live seat capacity in one place.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="md"
              aria-label="Refresh events"
              onClick={() => void loadEvents()}
              disabled={isLoading}
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </Button>
            <Button variant="primary" size="md" onClick={openCreateModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Event
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        {/* 4 Summary KPI Stat Cards */}
        <section aria-label="Event inventory summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Total Events
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.total}</p>
              <p className="mt-0.5 text-xs text-slate-500">All scheduled events</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 text-violet-600">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                Open Events
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.open}</p>
              <p className="mt-0.5 text-xs text-slate-500">Seats ready to book</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-amber-200/80 bg-white p-4 shadow-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                Low Seats
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.low}</p>
              <p className="mt-0.5 text-xs text-slate-500">1 to 15 seats left</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-rose-200/80 bg-white p-4 shadow-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                Full House
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.full}</p>
              <p className="mt-0.5 text-xs text-slate-500">0 seats remaining</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600">
              <XCircle className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        </section>

        {/* Search & Inline Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Filter className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />
            <span>Search &amp; Event Filters</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="relative sm:col-span-5">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search admin events"
                placeholder="Search by event name, venue, or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <option value="">All Categories</option>
                {EVENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="Filter by seat status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AdminStatusFilter)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <option value="">All Statuses</option>
                <option value="open">Open Events</option>
                <option value="low">Low Seats (&le; 15)</option>
                <option value="full">Full House (0 left)</option>
                <option value="started">Started</option>
              </select>
            </div>

            <div className="sm:col-span-1">
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                onClick={clearInlineFilters}
                disabled={!hasInlineFilters}
              >
                Clear
              </Button>
            </div>
          </div>
        </div>

        {/* Event CRUD Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
              >
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Unable to load events"
            description={error}
            action={
              <Button variant="primary" onClick={() => void loadEvents()}>
                Try Again
              </Button>
            }
          />
        ) : events.length === 0 ? (
          <EmptyState
            title="No events created yet"
            description="Create your first event to start selling tickets."
            action={
              <Button variant="primary" onClick={openCreateModal}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create First Event
              </Button>
            }
          />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No matching events"
            description="Try adjusting or clearing your search and status filters."
            action={
              <Button variant="secondary" onClick={clearInlineFilters}>
                Clear Filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => {
              const status = getEventStatus(event);
              const started = status === 'started';

              return (
                <article
                  key={event._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={event.category}>{event.category}</Badge>

                      {started ? (
                        <Badge variant="neutral">Started</Badge>
                      ) : status === 'full' ? (
                        <Badge variant="danger">Full House</Badge>
                      ) : status === 'low' ? (
                        <Badge variant="warning">{event.seatsAvailable} seats left</Badge>
                      ) : (
                        <Badge variant="success">{event.seatsAvailable} seats left</Badge>
                      )}
                    </div>

                    <div className="mt-3">
                      <h2 className="text-lg font-bold text-slate-900 line-clamp-1">
                        {event.name}
                      </h2>
                      <p className="text-xs font-mono text-slate-400">{event.eventCode}</p>
                    </div>

                    <dl className="mt-3 space-y-1 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <dt className="sr-only">Venue</dt>
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <dd className="truncate">{event.venue}</dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <dt className="sr-only">Date</dt>
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <dd>{formatDateTime(event.dateTime)}</dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/90 px-4 py-3">
                      <div>
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Ticket Price
                        </span>
                        <span className="text-lg font-extrabold text-slate-900">
                          {formatINR(event.ticketPrice)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Seats Left
                        </span>
                        <span
                          className={`text-sm font-bold ${
                            event.seatsAvailable === 0
                              ? 'text-rose-600'
                              : status === 'low'
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                          }`}
                        >
                          {event.seatsAvailable === 0
                            ? 'Full House (0)'
                            : `${event.seatsAvailable} left`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label={`Edit ${event.name}`}
                      onClick={() => openEditModal(event)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="border-rose-200 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete ${event.name}`}
                      onClick={() => setDeletingEvent(event)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>

                    <span
                      className="flex"
                      title={started ? 'Cannot add seats to a started event' : undefined}
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full border-violet-200 bg-violet-50/70 text-violet-700 hover:bg-violet-100"
                        disabled={started}
                        onClick={() => setSeatsEvent(event)}
                      >
                        <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Add Seats
                      </Button>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <EventFormModal
        isOpen={formOpen}
        initialEvent={editingEvent}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <AddSeatsModal
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onSeatsAdded={handleSeatsAdded}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Event"
        message={
          deletingEvent
            ? `Are you sure you want to delete "${deletingEvent.name}" (${deletingEvent.eventCode})? Any affected ticket holders will be notified that their refund is in process within 2-4 working days.`
            : ''
        }
        confirmLabel="Delete Event"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
