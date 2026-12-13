// Admin management dashboard for creating, updating, deleting events, and adding seats.
import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, PlusCircle, ShieldCheck, Trash2 } from 'lucide-react';
import { eventsApi } from '../api/eventsApi';
import { AddSeatsModal } from '../components/admin/AddSeatsModal';
import { EventFormModal } from '../components/admin/EventFormModal';
import { AtmosphericBackdrop } from '../components/layout/AtmosphericBackdrop';
import { Badge, Button, ConfirmDialog, EmptyState, Skeleton } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../types/api';
import type { EventItem } from '../types/event';
import { formatDateTime, formatINR, isEventPast } from '../utils/formatters';

export function AdminDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const toast = useToast();

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await eventsApi.listEvents(true);
      setEvents(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleSaved = (savedEvent: EventItem, isEditing: boolean) => {
    setEvents((prev) => {
      const next = isEditing
        ? prev.map((item) => (item._id === savedEvent._id ? savedEvent : item))
        : [...prev, savedEvent];
      return next.sort(
        (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
      );
    });
  };

  const handleSeatsAdded = (updatedEvent: EventItem) => {
    setEvents((prev) =>
      prev.map((item) => (item._id === updatedEvent._id ? updatedEvent : item))
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setIsDeleting(true);
    try {
      await eventsApi.deleteEvent(deletingEvent._id);
      setEvents((prev) => prev.filter((item) => item._id !== deletingEvent._id));
      toast.success(`Deleted event "${deletingEvent.name}".`);
      setDeletingEvent(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to delete event'));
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
    <div className="bg-slate-50/70 min-h-full">
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white text-slate-900">
        <AtmosphericBackdrop variant="white" imageOpacityClass="opacity-10" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="animate-fade-in-up">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100/90 px-3 py-1 text-xs font-semibold text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />
              Admin Workspace
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Admin Dashboard
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
              Create, update, and delete events or add extra seat inventory.
            </p>
          </div>
          <Button variant="primary" size="lg" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Event
          </Button>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full" />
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
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Venue & Date</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Seats</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((event) => {
                    const started = isEventPast(event.dateTime);
                    return (
                      <tr key={event._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900">{event.name}</div>
                          <div className="text-xs font-mono text-slate-500">{event.eventCode}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant={event.category}>{event.category}</Badge>
                            {started && <Badge variant="neutral">Started</Badge>}
                            {event.seatsAvailable === 0 && <Badge variant="danger">Sold out</Badge>}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-slate-600">
                          <div>{event.venue}</div>
                          <div className="text-xs text-slate-500">{formatDateTime(event.dateTime)}</div>
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-900">
                          {formatINR(event.ticketPrice)}
                        </td>
                        <td className="px-4 py-4 font-medium text-slate-700">
                          {event.seatsAvailable}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <span title={started ? 'Cannot add seats to a started event' : undefined}>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={started}
                                onClick={() => setSeatsEvent(event)}
                              >
                                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                Add Seats
                              </Button>
                            </span>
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
                              variant="danger"
                              size="sm"
                              aria-label={`Delete ${event.name}`}
                              onClick={() => setDeletingEvent(event)}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-4 md:hidden">
              {events.map((event) => {
                const started = isEventPast(event.dateTime);
                return (
                  <article
                    key={event._id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={event.category}>{event.category}</Badge>
                      <span className="text-xs font-mono text-slate-400">{event.eventCode}</span>
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">{event.name}</h2>
                      <p className="text-sm text-slate-600">{event.venue}</p>
                      <p className="text-xs text-slate-500">{formatDateTime(event.dateTime)}</p>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-slate-900">{formatINR(event.ticketPrice)}</span>
                      <span className="text-slate-600">{event.seatsAvailable} seats</span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={started}
                        onClick={() => setSeatsEvent(event)}
                      >
                        Add Seats
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => openEditModal(event)}>
                        Edit
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setDeletingEvent(event)}>
                        Delete
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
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
            ? `Are you sure you want to delete "${deletingEvent.name}" (${deletingEvent.eventCode})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Event"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
