// Zod validation schemas for admin event creation, editing, and seat additions.
import { z } from 'zod';
import { EVENT_CATEGORIES } from '../types/event';

export const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(30, 'Event code cannot exceed 30 characters'),
  name: z
    .string()
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(120, 'Event name cannot exceed 120 characters'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(120, 'Venue cannot exceed 120 characters'),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({ message: 'Please select a valid category' }),
  }),
  dateTime: z
    .string()
    .min(1, 'Event date and time is required')
    .refine((value) => {
      const parsed = new Date(value);
      return !Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now();
    }, 'Event date and time must be in the future'),
  ticketPrice: z
    .number({ invalid_type_error: 'Ticket price must be a valid number' })
    .min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number({ invalid_type_error: 'Seats must be a valid number' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Please enter a valid seat count' })
    .int('Seats must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
export type AddSeatsFormValues = z.infer<typeof addSeatsSchema>;
