// FR17 — real-time location push over WebSocket. Volunteers emit 'location:update',
// NGO/org/public dashboards subscribe to 'location:broadcast'.
// TODO: wire RedisService pub/sub in once deployed with >1 backend replica, so a socket
// connected to replica A still receives updates emitted on replica B.
import { WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody } from '@nestjs/websockets';
import { Server } from 'socket.io';
import { Injectable } from '@nestjs/common';
import { TrackingService, TrackingEventInput } from './tracking.service';

@Injectable()
@WebSocketGateway({ cors: true })
export class TrackingGateway {
  @WebSocketServer() server: Server;

  constructor(private trackingService: TrackingService) {}

  @SubscribeMessage('location:update')
  async handleLocationUpdate(@MessageBody() input: TrackingEventInput) {
    const event = await this.trackingService.record(input);
    this.server.emit('location:broadcast', event);
    return event;
  }
}
