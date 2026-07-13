import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PollsApplicationService } from './application/polls.application.service';
import { Poll } from './entities/poll.entity';
import { PollOption } from './entities/poll-option.entity';
import { PollVote } from './entities/poll-vote.entity';
import { TypeOrmPollRepository } from './infrastructure/typeorm/poll.repository';
import { PollsController } from './polls.controller';
import { PollRepositoryPort } from './domain/repository/poll.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Poll, PollOption, PollVote])],
  controllers: [PollsController],
  providers: [
    PollsApplicationService,
    {
      provide: PollRepositoryPort,
      useClass: TypeOrmPollRepository,
    },
  ],
  exports: [PollsApplicationService],
})
export class PollsModule {}
