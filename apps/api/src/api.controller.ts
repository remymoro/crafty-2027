import { randomUUID } from 'node:crypto';
import { CurrentUser, Public } from '@nestjs/authentication';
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
import { MessageNotFoundError } from '@crafty/core/application/messaging/message-not-found.error.js';
import { UserNotFoundError } from '@crafty/core/application/users/user-not-found.error.js';
import { DeleteMessageUseCase } from '@crafty/core/application/messaging/delete-message.usecase.js';
import { EditMessageUseCase } from '@crafty/core/application/messaging/edit-message.usecase.js';
import { FollowUserUseCase } from '@crafty/core/application/following/follow-user.usecase.js';
import { PostMessageUseCase } from '@crafty/core/application/messaging/post-message.usecase.js';
import {
  RegisterUserUseCase,
  UserNameTakenError,
} from '@crafty/core/application/authentication/register-user.usecase.js';
import { ReplyToMessageUseCase } from '@crafty/core/application/messaging/reply-to-message.usecase.js';
import { SearchUsersUseCase } from '@crafty/core/application/users/search-users.usecase.js';
import { UnfollowUserUseCase } from '@crafty/core/application/following/unfollow-user.usecase.js';
import { ViewFolloweesUseCase } from '@crafty/core/application/following/view-followees.usecase.js';
import { ViewConversationUseCase } from '@crafty/core/application/messaging/view-conversation.usecase.js';
import { ViewTimelineUseCase } from '@crafty/core/application/messaging/view-timeline.usecase.js';
import { ViewWallUseCase } from '@crafty/core/application/messaging/view-wall.usecase.js';
import { NotMessageAuthorError } from '@crafty/core/domain/messaging/message.js';
import { errorText } from '@crafty/shared/error-text.js';
import { ApiConversationPresenter } from './api.conversation.presenter.js';
import { POSITION_ERROR_TEXT, readPosition } from '@crafty/shared/message-position.js';
import { ApiTimelinePresenter } from './api.timeline.presenter.js';
import { ApiWallPresenter } from './api.wall.presenter.js';
import { required } from './required-fields.js';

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
    @Inject(ViewFolloweesUseCase) private readonly viewFolloweesUseCase: ViewFolloweesUseCase,
    @Inject(ViewTimelineUseCase) private readonly viewTimelineUseCase: ViewTimelineUseCase,
    @Inject(ViewWallUseCase) private readonly viewWallUseCase: ViewWallUseCase,
  ) {}

  @Public()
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
  @RouteSchema({ body: required('message') })
  async post(
    @CurrentUser('id') user: string,
    @Body() body: { message: string },
  ): Promise<void> {
    const result = await this.postMessageUseCase.handle({
      id: randomUUID(),
      author: user,
      text: body.message,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('reply')
  @RouteSchema({ body: required('messageId', 'message') })
  async reply(
    @CurrentUser('id') user: string,
    @Body() body: { messageId: string; message: string },
  ): Promise<void> {
    const result = await this.replyToMessageUseCase.handle({
      id: randomUUID(),
      author: user,
      text: body.message,
      messageId: body.messageId,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Public()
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
  @RouteSchema({ body: required('messageId', 'message') })
  async edit(
    @CurrentUser('id') user: string,
    @Body() body: { messageId: string; message: string },
  ): Promise<void> {
    const result = await this.editMessageUseCase.handle({
      user,
      messageId: body.messageId,
      text: body.message,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('delete')
  @HttpCode(200)
  @RouteSchema({ body: required('messageId') })
  async delete(
    @CurrentUser('id') user: string,
    @Body() body: { messageId: string },
  ): Promise<void> {
    const result = await this.deleteMessageUseCase.handle({ user, messageId: body.messageId });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('follow')
  @RouteSchema({ body: required('followee') })
  async follow(
    @CurrentUser('id') user: string,
    @Body() body: { followee: string },
  ): Promise<void> {
    const result = await this.followUserUseCase.handle({
      user,
      userToFollow: body.followee,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Post('unfollow')
  @HttpCode(200)
  @RouteSchema({ body: required('followee') })
  async unfollow(
    @CurrentUser('id') user: string,
    @Body() body: { followee: string },
  ): Promise<void> {
    const result = await this.unfollowUserUseCase.handle({
      user,
      userToUnfollow: body.followee,
    });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Get('followees')
  async followees(@CurrentUser('id') user: string): Promise<string[]> {
    const result = await this.viewFolloweesUseCase.handle({ user });
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
    return result.value;
  }

  @Public()
  @Get('view')
  @RouteSchema({ querystring: required('user') })
  async view(@Query('user') user: string, @Res() reply: FastifyReply): Promise<void> {
    const result = await this.viewTimelineUseCase.handle({ user }, new ApiTimelinePresenter(reply));
    if (result.isErr()) {
      throw toHttpException(result.error);
    }
  }

  @Public()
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
