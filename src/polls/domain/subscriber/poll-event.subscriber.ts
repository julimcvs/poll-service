import { Controller } from '@nestjs/common';
import { PollEventService } from '../../application/poll-event.service';
import { EventPattern, Payload } from '@nestjs/microservices';

@Controller()
export class PollEventSubscriber {
  constructor(private readonly events: PollEventService) {}

  @EventPattern('poll.updated')
  handlePollUpdated(@Payload() event: { pollId: string }) {
    this.events.emit(event.pollId, 'poll.updated');
  }
}
