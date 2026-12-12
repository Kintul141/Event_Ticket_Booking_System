// Admin modal form for creating or updating an event with React Hook Form + Zod.
import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { eventsApi } from '../../api/eventsApi';
import { useToast } from '../../context/ToastContext';
import { eventFormSchema, type EventFormValues } from '../../schemas/eventSchemas';
import { getApiErrorMessage } from '../../types/api';
import { EVENT_CATEGORIES, type EventItem } from '../../types/event';
import { Button, Input, Modal, Select } from '../ui';

export interface EventFormModalProps {
  isOpen: boolean;
  initialEvent: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem, isEditing: boolean) => void;
}

const CATEGORY_OPTIONS = EVENT_CATEGORIES.map((cat) => ({
  value: cat,
  label: cat.charAt(0).toUpperCase() + cat.slice(1),
}));

const toDateTimeLocalValue = (isoDate: string): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

export function EventFormModal({
  isOpen,
  initialEvent,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const isEditing = Boolean(initialEvent);
  const toast = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: '',
      name: '',
      venue: '',
      category: 'concert',
      dateTime: '',
      ticketPrice: 0,
      seatsAvailable: 50,
    },
  });

  useEffect(() => {
    if (!isOpen) return;

    if (initialEvent) {
      reset({
        eventCode: initialEvent.eventCode,
        name: initialEvent.name,
        venue: initialEvent.venue,
        category: initialEvent.category,
        dateTime: toDateTimeLocalValue(initialEvent.dateTime),
        ticketPrice: initialEvent.ticketPrice,
        seatsAvailable: initialEvent.seatsAvailable,
      });
    } else {
      reset({
        eventCode: '',
        name: '',
        venue: '',
        category: 'concert',
        dateTime: '',
        ticketPrice: 499,
        seatsAvailable: 100,
      });
    }
  }, [isOpen, initialEvent, reset]);

  const onSubmit = async (values: EventFormValues) => {
    const payload = {
      ...values,
      eventCode: values.eventCode.toUpperCase(),
      dateTime: new Date(values.dateTime).toISOString(),
    };

    try {
      const saved = isEditing && initialEvent
        ? await eventsApi.updateEvent(initialEvent._id, payload)
        : await eventsApi.createEvent(payload);

      toast.success(isEditing ? 'Event updated successfully.' : 'Event created successfully.');
      onSaved(saved, isEditing);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to save event'));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Event — ${initialEvent?.eventCode}` : 'Create New Event'}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Event Code"
            placeholder="EVT-2027-01"
            error={errors.eventCode?.message}
            {...register('eventCode')}
          />
          <Select
            label="Category"
            options={CATEGORY_OPTIONS}
            error={errors.category?.message}
            {...register('category')}
          />
        </div>

        <Input
          label="Event Name"
          placeholder="Indie Rock Night"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Venue"
          placeholder="City Arena"
          error={errors.venue?.message}
          {...register('venue')}
        />

        <Input
          label="Date & Time"
          type="datetime-local"
          error={errors.dateTime?.message}
          {...register('dateTime')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Ticket Price (₹)"
            type="number"
            min={0}
            step="0.01"
            error={errors.ticketPrice?.message}
            {...register('ticketPrice', { valueAsNumber: true })}
          />
          <Input
            label="Seats Available"
            type="number"
            min={0}
            step={1}
            error={errors.seatsAvailable?.message}
            {...register('seatsAvailable', { valueAsNumber: true })}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
