// The SignalR client on its own entry, so `@microsoft/signalr` stays an optional peer.
export { createHubClient, type HubClient, type HubClientOptions } from './CreateHubClient';
export { useHubClient, type HubHandle } from './UseHubClient';
