import { Poll } from './poll.model';

export interface PollRepositoryPort {
  save(poll: Poll): Promise<Poll>;
  update(poll: Poll): Promise<Poll>;
  delete(id: string): Promise<void>;
  findAll(): Promise<Poll[]>;
  findById(id: string): Promise<Poll | null>;
}
