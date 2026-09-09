// FR18 — live-push companion to notifications.service.ts. Volunteer/NGO/org/public
// clients join a room named after their userId on connect, then receive pushes here.
// TODO: authenticate the socket handshake (verify JWT) before trusting the joined room.
import { WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody, ConnectedSocket } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';

@Injectable()
@WebSocketGateway({ cors: true, namespace: '/notifications' })
export class NotificationGateway {
  @WebSocketServer() server: Server;

  @SubscribeMessage('join')
  handleJoin(@MessageBody() userId: string, @ConnectedSocket() client: Socket) {
    client.join(userId);
  }

  pushToUser(userId: string, payload: unknown) {
    this.server.to(userId).emit('notification:new', payload);
  }
}
