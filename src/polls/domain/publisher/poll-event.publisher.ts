import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class PollEventPublisher {
  constructor(@Inject('REDIS_EVENTS') private readonly client: ClientProxy) {}

  private readonly logger = new Logger(PollEventPublisher.name);

  publish(pollId: string, eventType: string) {
    this.client.emit(eventType, { pollId }).subscribe({
      next: (_) =>
        this.logger.debug(`Published message ${eventType} for poll ${pollId}`),
      error: this.logger.error(
        `Error publishing message ${eventType} for poll ${pollId}`,
      ),
    });
  }
}
