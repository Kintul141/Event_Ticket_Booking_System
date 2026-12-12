// Admin modal form for adding positive whole-number seats to an existing upcoming event.
import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { eventsApi } from '../../api/eventsApi';
import { useToast } from '../../context/ToastContext';
import { addSeatsSchema, type AddSeatsFormValues } from '../../schemas/eventSchemas';
import { getApiErrorMessage } from '../../types/api';
import type { EventItem } from '../../types/event';
import { Button, Input, Modal } from '../ui';

export interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSeatsAdded: (updatedEvent: EventItem) => void;
}

export function AddSeatsModal({ event, onClose, onSeatsAdded }: AddSeatsModalProps) {
  const toast = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddSeatsFormValues>({
    resolver: zodResolver(addSeatsSchema),
    defaultValues: { seats: 10 },
  });

  useEffect(() => {
    if (event) {
      reset({ seats: 10 });
    }
  }, [event, reset]);

  if (!event) return null;

  const onSubmit = async (values: AddSeatsFormValues) => {
    try {
      const updated = await eventsApi.addSeats(event._id, values.seats);
      toast.success(`Added ${values.seats} seats to ${event.name}.`);
      onSeatsAdded(updated);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to add seats'));
    }
  };

  return (
    <Modal
      isOpen={Boolean(event)}
      onClose={onClose}
      title={`Add Seats — ${event.name}`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <p className="text-sm text-slate-600">
          Event <span className="font-mono font-semibold text-slate-800">{event.eventCode}</span>{' '}
          currently has <strong className="text-slate-900">{event.seatsAvailable}</strong> seats available.
        </p>

        <Input
          label="Seats to Add"
          type="number"
          min={1}
          step={1}
          error={errors.seats?.message}
          {...register('seats', { valueAsNumber: true })}
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Add Seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
