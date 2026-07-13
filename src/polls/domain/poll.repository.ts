import { Poll } from './poll.model';

export abstract class PollRepositoryPort {
  abstract save(poll: Poll): Promise<Poll>;
  abstract update(poll: Poll): Promise<Poll>;
  abstract delete(id: string): Promise<void>;
  abstract findAll(): Promise<Poll[]>;
  abstract findById(id: string): Promise<Poll | null>;
}
