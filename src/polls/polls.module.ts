import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PollsApplicationService } from './application/polls.application.service';
import { Poll } from './entities/poll.entity';
import { PollOption } from './entities/poll-option.entity';
import { PollVote } from './entities/poll-vote.entity';
import { TypeOrmPollRepository } from './infrastructure/typeorm/poll.repository';
import { PollsController } from './polls.controller';
import { PollRepositoryPort } from './domain/repository/poll.repository';
import { PollEventService } from './application/poll-event.service';
import { PollEventSubscriber } from './domain/subscriber/poll-event.subscriber';
import { PollEventPublisher } from './domain/publisher/poll-event.publisher';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'REDIS_EVENTS',
        transport: Transport.REDIS,
        options: {
          host: process.env.REDIS_HOST ?? 'localhost',
          port: Number.parseInt(process.env.REDIS_PORT ?? '6379'),
        },
      },
    ]),
    TypeOrmModule.forFeature([Poll, PollOption, PollVote]),
  ],
  controllers: [PollsController, PollEventSubscriber],
  providers: [
    PollsApplicationService,
    PollEventService,
    PollEventPublisher,
    {
      provide: PollRepositoryPort,
      useClass: TypeOrmPollRepository,
    },
  ],
  exports: [PollsApplicationService],
})
export class PollsModule {}
