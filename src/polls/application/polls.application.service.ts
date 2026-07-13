import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Poll } from '../domain/models/poll.model';
import { PollRepositoryPort } from '../domain/repository/poll.repository';
import { PollDetailsDto } from '../domain/dto/poll-details.dto';
import { OptionDetailsDto } from '../domain/dto/option-details.dto';
import { PollEventPublisher } from '../domain/publisher/poll-event.publisher';

export interface CreatePollInput {
  question: string;
  startDate: string;
  endDate: string;
  options: string[];
}

export interface EditPollInput {
  question?: string;
  startDate?: string;
  endDate?: string;
  options?: string[];
}

@Injectable()
export class PollsApplicationService {
  constructor(
    private readonly pollRepository: PollRepositoryPort,
    private readonly pollEventPublisher: PollEventPublisher,
  ) {}

  async createPoll(input: CreatePollInput): Promise<Poll> {
    this.validateBasicData(
      input.question,
      input.startDate,
      input.endDate,
      input.options,
    );

    const poll = new Poll(
      undefined,
      input.question,
      new Date(input.startDate),
      new Date(input.endDate),
      input.options.map((text) => ({
        text,
      })),
    );

    return this.pollRepository.save(poll);
  }

  async editPoll(id: string, input: EditPollInput): Promise<Poll> {
    const existing = await this.pollRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Poll not found');
    }
    const poll = this.toPoll(existing);
    if (poll.status !== 'not_started') {
      throw new ConflictException('Poll cannot be edited after it starts');
    }

    const nextQuestion = input.question ?? poll.question;
    const nextStartDate = input.startDate
      ? new Date(input.startDate)
      : poll.startDate;
    const nextEndDate = input.endDate ? new Date(input.endDate) : poll.endDate;
    const nextOptions =
      input.options ?? poll.options.map((option) => option.text);

    this.validateBasicData(
      nextQuestion,
      nextStartDate.toISOString(),
      nextEndDate.toISOString(),
      nextOptions,
    );

    const updated = new Poll(
      existing.id,
      nextQuestion,
      nextStartDate,
      nextEndDate,
      nextOptions.map((text, index) => ({
        id: existing.options[index]?.id,
        text,
      })),
    );

    const response = await this.pollRepository.update(updated);
    this.pollEventPublisher.publish(id, 'poll.updated');
    return response;
  }

  async deletePoll(id: string): Promise<void> {
    const existing = await this.pollRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Poll not found');
    }

    this.pollEventPublisher.publish(id, 'poll.deleted');
    await this.pollRepository.delete(id);
  }

  async findPollsPaginated(
    pageNum: number,
    limitNum: number,
    status?: 'not_started' | 'started' | 'finished',
  ) {
    return await this.pollRepository.findPaginated(pageNum, limitNum, status);
  }

  async getPollDetails(id: string): Promise<PollDetailsDto> {
    const poll = await this.pollRepository.findById(id);

    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    const optionsDetails = await this.pollRepository.getOptionDetails(id);
    return this.toPollDetails(poll, optionsDetails);
  }

  async votePoll(
    pollId: string,
    optionId: string,
    userId: string,
  ): Promise<void> {
    if (!userId?.trim()) {
      throw new BadRequestException('Authenticated user id is required');
    }

    const dbPoll = await this.pollRepository.findById(pollId);
    if (!dbPoll) {
      throw new NotFoundException('Poll not found');
    }

    const option = await this.pollRepository.findOptionById(optionId);
    if (!option) {
      throw new NotFoundException('Option not found');
    }

    const poll = this.toPoll(dbPoll);

    if (poll.status !== 'started') {
      throw new ConflictException('Poll is not active for voting');
    }

    await this.pollRepository.vote(optionId, userId);
    this.pollEventPublisher.publish(pollId, 'poll.updated');
  }

  private toPoll(poll: Poll): Poll {
    return new Poll(
      poll.id,
      poll.question,
      poll.startDate instanceof Date
        ? poll.startDate
        : new Date(poll.startDate),
      poll.endDate instanceof Date ? poll.endDate : new Date(poll.endDate),
      poll.options.map((option) => ({
        id: option.id,
        text: option.text,
      })),
    );
  }

  private toPollDetails(
    poll: Poll,
    optionsDetails: { options: OptionDetailsDto[]; total: number },
  ): PollDetailsDto {
    return {
      id: poll.id!,
      question: poll.question,
      startDate:
        poll.startDate instanceof Date
          ? poll.startDate
          : new Date(poll.startDate),
      endDate:
        poll.endDate instanceof Date ? poll.endDate : new Date(poll.endDate),
      options: optionsDetails.options,
      voteCount: optionsDetails.total,
      status: poll.status,
    };
  }

  private validateBasicData(
    question: string,
    startDate: string,
    endDate: string,
    options: string[],
  ): void {
    if (!question?.trim()) {
      throw new BadRequestException('Question is required');
    }

    if (!startDate || Number.isNaN(new Date(startDate).getTime())) {
      throw new BadRequestException('Start date is required');
    }

    if (!endDate || Number.isNaN(new Date(endDate).getTime())) {
      throw new BadRequestException('End date is required');
    }

    if (new Date(startDate) >= new Date(endDate)) {
      throw new BadRequestException('End date must be after start date');
    }

    if (
      !options ||
      options.length < 2 ||
      options.some((option) => !option?.trim())
    ) {
      throw new BadRequestException(
        'At least two non-empty options are required',
      );
    }
  }
}
