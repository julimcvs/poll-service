import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Poll } from '../domain/poll.model';
import type { PollRepositoryPort } from '../domain/poll.repository.interface';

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
  constructor(private readonly pollRepository: PollRepositoryPort) {}

  async createPoll(input: CreatePollInput): Promise<Poll> {
    this.validateBasicData(input.question, input.startDate, input.endDate, input.options);

    const poll = new Poll(
      undefined,
      input.question,
      new Date(input.startDate),
      new Date(input.endDate),
      input.options.map((text, index) => ({
        id: `${index + 1}`,
        text,
      })),
    );

    return this.pollRepository.save(poll);
  }

  async editPoll(id: string, input: EditPollInput): Promise<Poll> {
    const existing = this.toPoll(await this.pollRepository.findById(id));
    if (!existing) {
      throw new NotFoundException('Poll not found');
    }

    if (existing.status !== 'not_started') {
      throw new ConflictException('Poll cannot be edited after it starts');
    }

    const nextQuestion = input.question ?? existing.question;
    const nextStartDate = input.startDate ? new Date(input.startDate) : existing.startDate;
    const nextEndDate = input.endDate ? new Date(input.endDate) : existing.endDate;
    const nextOptions = input.options ?? existing.options.map((option) => option.text);

    this.validateBasicData(nextQuestion, nextStartDate.toISOString(), nextEndDate.toISOString(), nextOptions);

    const updated = new Poll(
      existing.id,
      nextQuestion,
      nextStartDate,
      nextEndDate,
      nextOptions.map((text, index) => ({ id: `${index + 1}`, text })),
    );

    return this.pollRepository.update(updated);
  }

  async deletePoll(id: string): Promise<void> {
    const existing = await this.pollRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Poll not found');
    }

    await this.pollRepository.delete(id);
  }

  async listPolls(): Promise<Poll[]> {
    return this.pollRepository.findAll();
  }

  async listPollsByStatus(status: 'not_started' | 'started' | 'finished'): Promise<Poll[]> {
    const polls = await this.pollRepository.findAll();
    return polls.map((poll) => this.toPoll(poll)).filter((poll) => poll.status === status);
  }

  private toPoll(poll: Poll | any): Poll {
    if (!poll) {
      return null as unknown as Poll;
    }

    if (poll instanceof Poll) {
      return poll;
    }

    return new Poll(
      poll.id,
      poll.question,
      poll.startDate instanceof Date ? poll.startDate : new Date(poll.startDate),
      poll.endDate instanceof Date ? poll.endDate : new Date(poll.endDate),
      (poll.options ?? []).map((option: any, index: number) => ({
        id: option.id ?? `${index + 1}`,
        text: option.text,
      })),
    );
  }

  private validateBasicData(question: string, startDate: string, endDate: string, options: string[]): void {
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

    if (!options || options.length < 2 || options.some((option) => !option?.trim())) {
      throw new BadRequestException('At least two non-empty options are required');
    }
  }
}
