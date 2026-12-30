import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { HttpException } from '@nestjs/common';
import { RouteSchema } from '@nestjs/platform-fastify';
import type { FastifyReply } from 'fastify';
import {
  EditMessageUseCase,
  MessageNotFoundError,
} from '../../application/usecases/edit-message.usecase.js';
import { FollowUserUseCase } from '../../application/usecases/follow-user.usecase.js';
import { PostMessageUseCase } from '../../application/usecases/post-message.usecase.js';
import { ViewTimelineUseCase } from '../../application/usecases/view-timeline.usecase.js';
import { ViewWallUseCase } from '../../application/usecases/view-wall.usecase.js';
import { errorText } from '../error-text.js';
import { ApiTimelinePresenter } from './api.timeline.presenter.js';

// Fastify refuse la requête (400) s'il manque un de ces champs.
const required = (...fields: string[]) => ({
  type: 'object',
  required: fields,
  properties: Object.fromEntries(fields.map((field) => [field, { type: 'string' }])),
});

// Une erreur attendue : la requête est fausse, le serveur va bien.
const toHttpException = (error: Error): HttpException =>
  error instanceof MessageNotFoundError
    ? new NotFoundException(errorText(error))
    : new BadRequestException(errorText(error));

@Controller()
export class ApiController {
  constructor(
    @Inject(PostMessageUseCase) private readonly postMessageUseCase: PostMessageUseCase,
    @Inject(EditMessageUseCase) private readonly editMessageUseCase: EditMessageUseCase,
    @Inject(FollowUserUseCase) private readonly followUserUseCase: FollowUserUseCase,
    @Inject(ViewTimelineUseCase) private readonly viewTimelineUseCase: ViewTimelineUseCase,
    @Inject(ViewWallUseCase) private readonly viewWallUseCase: ViewWallUseCase,
  ) {}

  @Post('post')
  @RouteSchema({ body: required('user', 'message') })
  async post(@Body() body: { user: string; message: string }): Promise<void> {
    const result = await this.postMessageUseCase.handle({
      id: randomUUID(),
      author: body.user,
      text: body.message,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('edit')
  @HttpCode(200)
  @RouteSchema({ body: required('messageId', 'message') })
  async edit(@Body() body: { messageId: string; message: string }): Promise<void> {
    const result = await this.editMessageUseCase.handle({
      messageId: body.messageId,
      text: body.message,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('follow')
  @RouteSchema({ body: required('user', 'followee') })
  async follow(@Body() body: { user: string; followee: string }): Promise<void> {
    await this.followUserUseCase.handle({ user: body.user, userToFollow: body.followee });
  }

  @Get('view')
  @RouteSchema({ querystring: required('user') })
  async view(@Query('user') user: string, @Res() reply: FastifyReply): Promise<void> {
    await this.viewTimelineUseCase.handle({ user }, new ApiTimelinePresenter(reply));
  }

  @Get('wall')
  @RouteSchema({ querystring: required('user') })
  async wall(@Query('user') user: string, @Res() reply: FastifyReply): Promise<void> {
    await this.viewWallUseCase.handle({ user }, new ApiTimelinePresenter(reply));
  }
}
