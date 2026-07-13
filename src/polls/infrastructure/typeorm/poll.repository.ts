import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FindOptionsWhere,
  IsNull,
  LessThan,
  LessThanOrEqual,
  MoreThan,
  Repository,
} from 'typeorm';
import { Poll as PollEntity } from '../../entities/poll.entity';
import { PollOption } from '../../entities/poll-option.entity';
import { PollVote } from '../../entities/poll-vote.entity';
import { Poll } from '../../domain/models/poll.model';
import { PollRepositoryPort } from '../../domain/repository/poll.repository';
import { OptionDetailsDto } from 'src/polls/domain/dto/option-details.dto';
import { Page } from '../../domain/dto/page.dto';

@Injectable()
export class TypeOrmPollRepository extends PollRepositoryPort {
  constructor(
    @InjectRepository(PollEntity)
    private readonly repository: Repository<PollEntity>,
    @InjectRepository(PollOption)
    private readonly optionRepository: Repository<PollOption>,
    @InjectRepository(PollVote)
    private readonly voteRepository: Repository<PollVote>,
  ) {
    super();
  }

  private readonly logger = new Logger(TypeOrmPollRepository.name);

  async save(poll: Poll): Promise<Poll> {
    const entity = this.repository.create({
      id: poll.id,
      question: poll.question,
      startDate: poll.startDate,
      endDate: poll.endDate,
      options: poll.options.map((option) => ({
        id: option.id,
        text: option.text,
      })),
    });

    const saved = await this.repository.save(entity);
    return this.mapEntity(saved);
  }

  async update(poll: Poll): Promise<Poll> {
    const entity = await this.repository.preload({
      id: poll.id,
      question: poll.question,
      startDate: poll.startDate,
      endDate: poll.endDate,
      options: poll.options.map((option) => ({
        id: option.id,
        text: option.text,
      })),
    });

    if (!entity) {
      throw new Error('Poll not found');
    }

    const saved = await this.repository.save(entity);
    return this.mapEntity(saved);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findById(id: string): Promise<Poll | null> {
    const poll = await this.repository.findOne({
      where: { id },
      relations: { options: true },
    });
    return poll ? this.mapEntity(poll) : null;
  }

  async findOptionById(id: string): Promise<PollOption | null> {
    return await this.optionRepository.findOne({
      where: { id },
    });
  }

  async findPaginated(
    page: number,
    limit: number,
    status: 'not_started' | 'started' | 'finished' | undefined,
  ): Promise<Page<Poll & { totalVotes: number }>> {
    const [entities, total] = await this.repository.findAndCount({
      relations: { options: true },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
      where: {
        ...this.getFilterByStatus(status),
      },
    });

    const totalPages = Math.ceil(total / limit);

    if (entities.length === 0) {
      return { content: [], total, totalPages };
    }

    const pollIds = entities.map((e) => e.id);

    const voteCounts = await this.voteRepository
      .createQueryBuilder('vote')
      .innerJoin('vote.pollOption', 'option')
      .select('option.pollId', 'pollId')
      .addSelect('COUNT(vote.id)', 'count')
      .where('option.pollId IN (:...pollIds)', { pollIds })
      .groupBy('option.pollId')
      .getRawMany();

    const countMap = new Map<string, number>(
      voteCounts.map((v) => [v.pollId, parseInt(v.count, 10)]),
    );

    const polls = entities.map((entity) => {
      const poll = this.mapEntity(entity);
      return {
        ...poll,
        status: poll.status,
        totalVotes: countMap.get(entity.id) ?? 0,
      };
    });

    return { content: polls, total, totalPages };
  }

  async getOptionDetails(
    pollId: string,
  ): Promise<{ options: OptionDetailsDto[]; total: number }> {
    const result = await this.optionRepository
      .createQueryBuilder('option')
      .leftJoin('option.votes', 'vote')
      .select('option.id', 'optionId')
      .addSelect('option.text', 'text')
      .addSelect('COUNT(vote.id)', 'votes')
      .where('option.pollId = :pollId', { pollId })
      .groupBy('option.id')
      .addOrderBy('option.id', 'ASC')
      .getRawMany();

    const total = result.reduce(
      (sum, r) => sum + Number.parseInt(r.votes, 10),
      0,
    );

    const options: OptionDetailsDto[] = result.map((r) => {
      const count = Number.parseInt(r.votes, 10);
      return {
        id: r.optionId,
        text: r.text,
        count,
        percentage: total > 0 ? (count / total) * 100 : 0,
      };
    });

    return { options, total };
  }

  async vote(optionId: string, userId: string): Promise<void> {
    await this.voteRepository.delete({ userId });
    await this.voteRepository.save({
      pollOptionId: optionId,
      userId,
    } as PollVote);
  }

  private getFilterByStatus(
    status?: 'not_started' | 'started' | 'finished',
  ): FindOptionsWhere<PollEntity> {
    const statusFilter: FindOptionsWhere<PollEntity> = {
      deletedAt: IsNull(),
    };

    const now = new Date();

    switch (status) {
      case 'finished':
        statusFilter.endDate = LessThan(now);
        break;
      case 'started':
        statusFilter.startDate = LessThanOrEqual(now);
        statusFilter.endDate = MoreThan(now);
        break;
      case 'not_started':
        statusFilter.startDate = MoreThan(now);
        break;
      default:
        break;
    }

    return statusFilter;
  }
  private mapEntity(entity: PollEntity): Poll {
    return new Poll(
      entity.id,
      entity.question,
      entity.startDate,
      entity.endDate,
      entity.options?.map((option) => ({ id: option.id, text: option.text })) ??
        [],
    );
  }
}
