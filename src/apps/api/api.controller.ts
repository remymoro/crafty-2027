import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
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
import { MessageNotFoundError } from '../../application/message-not-found.error.js';
import { UserNotFoundError } from '../../application/user-not-found.error.js';
import { DeleteMessageUseCase } from '../../application/usecases/delete-message.usecase.js';
import { EditMessageUseCase } from '../../application/usecases/edit-message.usecase.js';
import { FollowUserUseCase } from '../../application/usecases/follow-user.usecase.js';
import { PostMessageUseCase } from '../../application/usecases/post-message.usecase.js';
import {
  RegisterUserUseCase,
  UserNameTakenError,
} from '../../application/usecases/register-user.usecase.js';
import { ReplyToMessageUseCase } from '../../application/usecases/reply-to-message.usecase.js';
import { SearchUsersUseCase } from '../../application/usecases/search-users.usecase.js';
import { UnfollowUserUseCase } from '../../application/usecases/unfollow-user.usecase.js';
import { ViewConversationUseCase } from '../../application/usecases/view-conversation.usecase.js';
import { ViewTimelineUseCase } from '../../application/usecases/view-timeline.usecase.js';
import { ViewWallUseCase } from '../../application/usecases/view-wall.usecase.js';
import { NotMessageAuthorError } from '../../domain/message.js';
import { errorText } from '../error-text.js';
import { ApiConversationPresenter } from './api.conversation.presenter.js';
import { POSITION_ERROR_TEXT, readPosition } from '../message-position.js';
import { ApiTimelinePresenter } from './api.timeline.presenter.js';
import { ApiWallPresenter } from './api.wall.presenter.js';

// Fastify refuse la requête (400) s'il manque un de ces champs.
const required = (...fields: string[]) => ({
  type: 'object',
  required: fields,
  properties: Object.fromEntries(fields.map((field) => [field, { type: 'string' }])),
});

// Une erreur attendue : la requête est fausse, le serveur va bien.
const toHttpException = (error: Error): HttpException => {
  if (error instanceof MessageNotFoundError || error instanceof UserNotFoundError) {
    return new NotFoundException(errorText(error));
  }
  if (error instanceof NotMessageAuthorError) {
    return new ForbiddenException(errorText(error));
  }
  if (error instanceof UserNameTakenError) {
    return new ConflictException(errorText(error));
  }
  return new BadRequestException(errorText(error));
};

@Controller()
export class ApiController {
  constructor(
    @Inject(RegisterUserUseCase) private readonly registerUserUseCase: RegisterUserUseCase,
    @Inject(SearchUsersUseCase) private readonly searchUsersUseCase: SearchUsersUseCase,
    @Inject(PostMessageUseCase) private readonly postMessageUseCase: PostMessageUseCase,
    @Inject(ReplyToMessageUseCase) private readonly replyToMessageUseCase: ReplyToMessageUseCase,
    @Inject(ViewConversationUseCase)
    private readonly viewConversationUseCase: ViewConversationUseCase,
    @Inject(EditMessageUseCase) private readonly editMessageUseCase: EditMessageUseCase,
    @Inject(DeleteMessageUseCase) private readonly deleteMessageUseCase: DeleteMessageUseCase,
    @Inject(FollowUserUseCase) private readonly followUserUseCase: FollowUserUseCase,
    @Inject(UnfollowUserUseCase) private readonly unfollowUserUseCase: UnfollowUserUseCase,
    @Inject(ViewTimelineUseCase) private readonly viewTimelineUseCase: ViewTimelineUseCase,
    @Inject(ViewWallUseCase) private readonly viewWallUseCase: ViewWallUseCase,
  ) {}

  @Post('register')
  @RouteSchema({ body: required('user', 'password') })
  async register(@Body() body: { user: string; password: string }): Promise<void> {
    const result = await this.registerUserUseCase.handle({
      name: body.user,
      password: body.password,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Get('users')
  @RouteSchema({ querystring: required('search') })
  users(@Query('search') search: string): Promise<string[]> {
    return this.searchUsersUseCase.handle({ search });
  }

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

  @Post('reply')
  @RouteSchema({ body: required('user', 'messageId', 'message') })
  async reply(@Body() body: { user: string; messageId: string; message: string }): Promise<void> {
    const result = await this.replyToMessageUseCase.handle({
      id: randomUUID(),
      author: body.user,
      text: body.message,
      messageId: body.messageId,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Get('conversation')
  @RouteSchema({ querystring: required('messageId') })
  async conversation(
    @Query('messageId') messageId: string,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const result = await this.viewConversationUseCase.handle(
      { messageId },
      new ApiConversationPresenter(reply),
    );
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('edit')
  @HttpCode(200)
  @RouteSchema({ body: required('user', 'messageId', 'message') })
  async edit(@Body() body: { user: string; messageId: string; message: string }): Promise<void> {
    const result = await this.editMessageUseCase.handle({
      user: body.user,
      messageId: body.messageId,
      text: body.message,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('delete')
  @HttpCode(200)
  @RouteSchema({ body: required('user', 'messageId') })
  async delete(@Body() body: { user: string; messageId: string }): Promise<void> {
    const result = await this.deleteMessageUseCase.handle(body);
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('follow')
  @RouteSchema({ body: required('user', 'followee') })
  async follow(@Body() body: { user: string; followee: string }): Promise<void> {
    const result = await this.followUserUseCase.handle({
      user: body.user,
      userToFollow: body.followee,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('unfollow')
  @HttpCode(200)
  @RouteSchema({ body: required('user', 'followee') })
  async unfollow(@Body() body: { user: string; followee: string }): Promise<void> {
    const result = await this.unfollowUserUseCase.handle({
      user: body.user,
      userToUnfollow: body.followee,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Get('view')
  @RouteSchema({ querystring: required('user') })
  async view(@Query('user') user: string, @Res() reply: FastifyReply): Promise<void> {
    const result = await this.viewTimelineUseCase.handle({ user }, new ApiTimelinePresenter(reply));
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Get('wall')
  @RouteSchema({ querystring: required('user') })
  async wall(
    @Query('user') user: string,
    @Query('before') before: string | undefined,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const position = before === undefined ? undefined : readPosition(before);
    if (before !== undefined && !position) {
      throw new BadRequestException(POSITION_ERROR_TEXT);
    }

    const result = await this.viewWallUseCase.handle(
      { user, before: position },
      new ApiWallPresenter(reply),
    );
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }
}
