import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PollsApplicationService, CreatePollInput, EditPollInput } from './application/polls.application.service';

@Controller('polls')
export class PollsController {
  constructor(private readonly pollsApplicationService: PollsApplicationService) {}

  @Post()
  create(@Body() body: CreatePollInput) {
    return this.pollsApplicationService.createPoll(body);
  }

  @Patch(':id')
  edit(@Param('id') id: string, @Body() body: EditPollInput) {
    return this.pollsApplicationService.editPoll(id, body);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.pollsApplicationService.deletePoll(id);
  }

  @Get()
  list(@Query('status') status?: 'not_started' | 'started' | 'finished') {
    if (status) {
      return this.pollsApplicationService.listPollsByStatus(status);
    }

    return this.pollsApplicationService.listPolls();
  }
}
