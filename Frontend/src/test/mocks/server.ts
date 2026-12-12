// Shared MSW server instance for Vitest Node/jsdom test runs.
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);
