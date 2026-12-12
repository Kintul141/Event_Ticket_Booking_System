// Hook managing event listing, debounced search filtering, and baseline seat tracking.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { eventsApi } from '../api/eventsApi';
import { getApiErrorMessage } from '../types/api';
import type { EventItem, EventSearchParams } from '../types/event';
import { useDebounce } from './useDebounce';

export const EMPTY_EVENT_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const hasActiveFilters = (filters: EventSearchParams): boolean =>
  Boolean(
    filters.name?.trim() ||
      filters.venue?.trim() ||
      filters.category ||
      filters.startDate ||
      filters.endDate ||
      (filters.minPrice !== undefined && filters.minPrice !== '') ||
      (filters.maxPrice !== undefined && filters.maxPrice !== '')
  );

export function useEvents(debounceMs = 300) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [initialSeatsMap, setInitialSeatsMap] = useState<Record<string, number>>({});
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_EVENT_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedFilters = useDebounce(filters, debounceMs);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = hasActiveFilters(debouncedFilters)
        ? await eventsApi.searchEvents(debouncedFilters)
        : await eventsApi.listEvents();

      setEvents(data);
      setInitialSeatsMap((prev) => {
        const next = { ...prev };
        for (const evt of data) {
          if (next[evt._id] === undefined || evt.seatsAvailable > next[evt._id]) {
            next[evt._id] = evt.seatsAvailable;
          }
        }
        return next;
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events'));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedFilters]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const updateEventSeats = useCallback((eventId: string, nextSeatsAvailable: number) => {
    setEvents((prev) =>
      prev.map((evt) =>
        evt._id === eventId ? { ...evt, seatsAvailable: Math.max(0, nextSeatsAvailable) } : evt
      )
    );
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(EMPTY_EVENT_FILTERS);
  }, []);

  const activeFilterCount = useMemo(
    () =>
      [
        filters.name?.trim(),
        filters.venue?.trim(),
        filters.category,
        filters.startDate,
        filters.endDate,
        filters.minPrice !== undefined && filters.minPrice !== '' ? 'min' : '',
        filters.maxPrice !== undefined && filters.maxPrice !== '' ? 'max' : '',
      ].filter(Boolean).length,
    [filters]
  );

  return {
    events,
    initialSeatsMap,
    filters,
    setFilters,
    resetFilters,
    activeFilterCount,
    isLoading,
    error,
    refetch: fetchEvents,
    updateEventSeats,
  };
}
