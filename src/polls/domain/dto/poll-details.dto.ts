import { OptionDetailsDto } from './option-details.dto';

export interface PollDetailsDto {
  id: string;
  question: string;
  startDate: Date;
  endDate: Date;
  options: OptionDetailsDto[];
  voteCount: number;
  status: 'not_started' | 'started' | 'finished';
}
