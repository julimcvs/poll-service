import 'reflect-metadata';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { PollOption } from './poll-option.entity';

@Entity({ name: 'poll_vote' })
export class PollVote {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'poll_option_id', type: 'uuid' })
  pollOptionId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => PollOption, (option) => option.votes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'poll_option_id' })
  pollOption: Relation<PollOption>;
}
