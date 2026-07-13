import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Poll as PollEntity } from '../../entities/poll.entity';
import { Poll } from '../../domain/poll.model';
import { PollRepositoryPort } from '../../domain/poll.repository';

@Injectable()
export class TypeOrmPollRepository extends PollRepositoryPort {
  constructor(
    @InjectRepository(PollEntity)
    private readonly repository: Repository<PollEntity>,
  ) {
    super();
  }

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

  async findAll(): Promise<Poll[]> {
    const polls = await this.repository.find({ relations: ['options'] });
    return polls.map((poll) => this.mapEntity(poll));
  }

  async findById(id: string): Promise<Poll | null> {
    const poll = await this.repository.findOne({ where: { id }, relations: ['options'] });
    return poll ? this.mapEntity(poll) : null;
  }

  private mapEntity(entity: PollEntity): Poll {
    return new Poll(
      entity.id,
      entity.question,
      entity.startDate,
      entity.endDate,
      entity.options?.map((option) => ({ id: option.id, text: option.text })) ?? [],
    );
  }
}
