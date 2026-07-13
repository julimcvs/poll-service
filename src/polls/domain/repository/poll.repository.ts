import { OptionDetailsDto } from '../dto/option-details.dto';
import { Poll } from '../models/poll.model';
import { PollOption } from '../../entities/poll-option.entity';
import { Page } from '../dto/page.dto';

export abstract class PollRepositoryPort {
  abstract save(poll: Poll): Promise<Poll>;
  abstract update(poll: Poll): Promise<Poll>;
  abstract delete(id: string): Promise<void>;
  abstract findById(id: string): Promise<Poll | null>;
  abstract findOptionById(id: string): Promise<PollOption | null>;
  abstract findPaginated(
    pageNum: number,
    limitNum: number,
    status: 'not_started' | 'started' | 'finished' | undefined,
  ): Promise<Page<Poll & { totalVotes: number }>>;
  abstract getOptionDetails(
    pollId: string,
  ): Promise<{ options: OptionDetailsDto[]; total: number }>;
  abstract vote(optionId: string, userId: string): Promise<void>;
}
