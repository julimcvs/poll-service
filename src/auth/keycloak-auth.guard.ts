import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class KeycloakAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authorization = request.headers.authorization;

    const isSseEndpoint =
      request.method === 'GET' && /^\/polls\/[^/]+\/events$/.test(request.url);

    if (isSseEndpoint) {
      return true;
    }

    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer token is required');
    }

    const token = authorization.replace('Bearer ', '').trim();
    const keycloakBaseUrl = process.env.KEYCLOAK_URL ?? 'http://localhost:8080';
    const realm = process.env.KEYCLOAK_REALM ?? 'master';
    const userInfoUrl = `${keycloakBaseUrl}/realms/${realm}/protocol/openid-connect/userinfo`;

    try {
      const response = await fetch(userInfoUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new UnauthorizedException('Invalid Keycloak token');
      }

      const user = await response.json();
      request.user = user;
      return true;
    } catch (error) {
      throw new UnauthorizedException('Invalid Keycloak token');
    }
  }
}
