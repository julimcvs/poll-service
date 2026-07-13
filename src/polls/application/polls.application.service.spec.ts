import {
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PollsApplicationService } from './polls.application.service';

describe('PollsApplicationService', () => {
  it('creates a poll when data is valid', async () => {
    const repository = {
      save: jest
        .fn()
        .mockImplementation(async (poll) => ({ ...poll, id: 'poll-1' })),
      findAll: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    const service = new PollsApplicationService(repository as any);

    const result = await service.createPoll({
      question: 'Favorite framework?',
      startDate: '2030-01-01T10:00:00.000Z',
      endDate: '2030-01-02T10:00:00.000Z',
      options: ['NestJS', 'Fastify'],
    });

    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(result.question).toBe('Favorite framework?');
    expect(result.options).toHaveLength(2);
  });

  it('rejects polls with fewer than two options', async () => {
    const service = new PollsApplicationService({} as any);

    await expect(
      service.createPoll({
        question: 'Only one option',
        startDate: '2030-01-01T10:00:00.000Z',
        endDate: '2030-01-02T10:00:00.000Z',
        options: ['Only one'],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects editing after the poll has started', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue({
        id: 'poll-1',
        question: 'Old question',
        startDate: new Date('2000-01-01T00:00:00.000Z'),
        endDate: new Date('2100-01-01T00:00:00.000Z'),
        options: [],
      }),
      update: jest.fn(),
      save: jest.fn(),
      findAll: jest.fn(),
      delete: jest.fn(),
      vote: jest.fn(),
    };

    const service = new PollsApplicationService(repository as any);

    await expect(
      service.editPoll('poll-1', {
        question: 'New question',
        startDate: '2030-01-01T10:00:00.000Z',
        endDate: '2030-01-02T10:00:00.000Z',
        options: ['One', 'Two'],
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('does not derive option ids from array positions', async () => {
    const repository = {
      save: jest
        .fn()
        .mockImplementation(async (poll) => ({ ...poll, id: 'poll-1' })),
      findAll: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      vote: jest.fn(),
    };

    const service = new PollsApplicationService(repository as any);

    const result = await service.createPoll({
      question: 'Favorite framework?',
      startDate: '2030-01-01T10:00:00.000Z',
      endDate: '2030-01-02T10:00:00.000Z',
      options: ['NestJS', 'Fastify'],
    });

    expect(result.options.every((option) => option.id === undefined)).toBe(
      true,
    );
  });

  it('returns polls grouped by derived status', async () => {
    const repository = {
      findAll: jest.fn().mockResolvedValue([
        {
          id: 'a',
          question: 'A',
          startDate: new Date('2100-01-01T00:00:00.000Z'),
          endDate: new Date('2200-01-01T00:00:00.000Z'),
          options: [],
        },
        {
          id: 'b',
          question: 'B',
          startDate: new Date('2000-01-01T00:00:00.000Z'),
          endDate: new Date('2100-01-01T00:00:00.000Z'),
          options: [],
        },
        {
          id: 'c',
          question: 'C',
          startDate: new Date('2000-01-01T00:00:00.000Z'),
          endDate: new Date('2001-01-01T00:00:00.000Z'),
          options: [],
        },
      ]),
      save: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      vote: jest.fn(),
    };

    const service = new PollsApplicationService(repository as any);

    const notStarted = await service.listPollsByStatus('not_started');
    const started = await service.listPollsByStatus('started');
    const finished = await service.listPollsByStatus('finished');

    expect(notStarted.map((poll) => poll.id)).toEqual(['a']);
    expect(started.map((poll) => poll.id)).toEqual(['b']);
    expect(finished.map((poll) => poll.id)).toEqual(['c']);
  });

  it('returns poll details by id', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue({
        id: 'poll-1',
        question: 'Favorite framework?',
        startDate: new Date('2030-01-01T00:00:00.000Z'),
        endDate: new Date('2031-01-01T00:00:00.000Z'),
        options: [{ id: 'opt-1', text: 'NestJS' }],
      }),
      save: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      vote: jest.fn(),
    };

    const service = new PollsApplicationService(repository as any);

    const result = await service.getPollDetails('poll-1');

    expect(result.id).toBe('poll-1');
    expect(result.question).toBe('Favorite framework?');
  });

  it('registers a vote for an active poll using the authenticated user id', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue({
        id: 'poll-1',
        question: 'Favorite framework?',
        startDate: new Date('2000-01-01T00:00:00.000Z'),
        endDate: new Date('2100-01-01T00:00:00.000Z'),
        options: [{ id: 'opt-1', text: 'NestJS' }],
      }),
      save: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      vote: jest.fn().mockResolvedValue(undefined),
    };

    const service = new PollsApplicationService(repository as any);

    await expect(
      service.votePoll('poll-1', 'opt-1', 'user-123'),
    ).resolves.toBeUndefined();
    expect(repository.vote).toHaveBeenCalledWith('poll-1', 'opt-1', 'user-123');
  });
});
