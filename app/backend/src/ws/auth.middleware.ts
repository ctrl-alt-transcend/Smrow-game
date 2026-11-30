import { readSecret } from '../strategies/readSecret';
import { parseCookie } from 'cookie';
import { AUTH } from '../config/config';
import type { JwtPayload } from 'shared';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';
import type { SocketClient } from './socket.types';
import { ACCESS_COOKIE } from '../auth/auth.cookies';

export function authMiddleware(jwtService: JwtService, logger: Logger) {
  return (client: SocketClient, next: (err?: Error) => void) => {
    try {
      const cookies = parseCookie(client.handshake.headers.cookie ?? '');
      const token = cookies?.[ACCESS_COOKIE];
      if (!token) {
        throw new Error('JWT must be provided');
      }
      const payload = jwtService.verify<JwtPayload>(token, {
        secret: readSecret(AUTH.JWT_FILE),
      });
      client.data.user = { id: payload.sub, username: payload.username };
      next();
    } catch (error) {
      logger.warn(
        `Client connection rejected: ${client.id} - ${(error as Error).message}`,
      );
      next(new Error('Authentication error'));
    }
  };
}
