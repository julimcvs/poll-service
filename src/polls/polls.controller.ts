import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Sse,
} from '@nestjs/common';
import type {
  CreatePollInput,
  EditPollInput,
} from './application/polls.application.service';
import { PollsApplicationService } from './application/polls.application.service';
import { PollEventService } from './application/poll-event.service';

interface VotePollInput {
  optionId: string;
}

@Controller('polls')
export class PollsController {
  constructor(
    private readonly pollsApplicationService: PollsApplicationService,
    private readonly pollEvents: PollEventService,
  ) {}

  @Post()
  async create(@Body() body: CreatePollInput) {
    return await this.pollsApplicationService.createPoll(body);
  }

  @Patch(':id')
  async edit(@Param('id') id: string, @Body() body: EditPollInput) {
    return await this.pollsApplicationService.editPoll(id, body);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return await this.pollsApplicationService.deletePoll(id);
  }

  @Get()
  async findPollsPaginated(
    @Query('status') status?: 'not_started' | 'started' | 'finished',
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    const pageNum = Number(page) || 1;
    const limitNum = Math.min(Number(limit) || 10, 100);
    return await this.pollsApplicationService.findPollsPaginated(
      pageNum,
      limitNum,
      status,
    );
  }

  @Get(':id')
  async getDetails(@Param('id') id: string) {
    return await this.pollsApplicationService.getPollDetails(id);
  }

  @Sse(':id/events')
  events(@Param('id') id: string) {
    return this.pollEvents.stream(id);
  }

  @Post(':id/vote')
  async vote(
    @Param('id') id: string,
    @Body() body: VotePollInput,
    @Req() req: any,
  ) {
    const userId = req.user?.sub ?? req.user?.id;
    return await this.pollsApplicationService.votePoll(
      id,
      body.optionId,
      userId,
    );
  }
}
