import { httpEventsClient, type EventsGateway } from '@/shared/api/httpEventsClient';
import { mockEventsClient } from '@/shared/api/mocks/mockEventsClient';
import { clientEnv } from '@/shared/config/env';

export const eventsGateway: EventsGateway = clientEnv.useMockApi
  ? mockEventsClient
  : httpEventsClient;
