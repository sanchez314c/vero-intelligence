/**
 * Comment Service
 *
 * Manages threaded comments on cases, evidence, hypotheses, and graph nodes
 */

import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import {
  Comment,
  CommentWithThread,
  CommentableEntityType,
  Reaction,
  ReactionType,
} from "../entities/comment.entity";
import {
  CreateCommentDto,
  UpdateCommentDto,
  CommentQueryDto,
  CommentListResponseDto,
  extractMentions,
  sanitizeCommentContent,
} from "../dto/create-comment.dto";

/**
 * Comment service configuration
 */
export interface CommentServiceConfig {
  maxCommentLength: number;
  maxMentionsPerComment: number;
  maxReactionsPerComment: number;
  allowEditAfterMinutes: number;
}

const DEFAULT_CONFIG: CommentServiceConfig = {
  maxCommentLength: 10000,
  maxMentionsPerComment: 20,
  maxReactionsPerComment: 100,
  allowEditAfterMinutes: 60,
};

/**
 * Comment event types for real-time updates
 */
export interface CommentEvent {
  type:
    | "created"
    | "updated"
    | "deleted"
    | "resolved"
    | "reaction_added"
    | "reaction_removed";
  comment: Comment;
  caseId: string;
  actorId: string;
}

@Injectable()
export class CommentService {
  private readonly logger = new Logger(CommentService.name);
  private config: CommentServiceConfig;

  /** In-memory store for comments (in production, this would be a database) */
  private comments: Map<string, Comment> = new Map();

  /** Index: entityKey -> commentIds */
  private entityIndex: Map<string, Set<string>> = new Map();

  /** Index: caseId -> commentIds */
  private caseIndex: Map<string, Set<string>> = new Map();

  /** Index: parentId -> childIds */
  private threadIndex: Map<string, Set<string>> = new Map();

  /** Event listeners */
  private eventListeners: Set<(event: CommentEvent) => void> = new Set();

  constructor(config?: Partial<CommentServiceConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Generate entity key for indexing
   */
  private getEntityKey(
    entityType: CommentableEntityType,
    entityId: string,
  ): string {
    return `${entityType}:${entityId}`;
  }

  /**
   * Create a new comment
   */
  public async create(
    dto: CreateCommentDto,
    authorId: string,
    organizationId: string,
  ): Promise<Comment> {
    // Sanitize content
    const content = sanitizeCommentContent(dto.content);
    if (content.length === 0) {
      throw new BadRequestException("Comment content cannot be empty");
    }
    if (content.length > this.config.maxCommentLength) {
      throw new BadRequestException(
        `Comment exceeds maximum length of ${this.config.maxCommentLength}`,
      );
    }

    // Extract mentions
    const mentionMatches = extractMentions(content);
    if (mentionMatches.length > this.config.maxMentionsPerComment) {
      throw new BadRequestException(
        `Too many mentions (max ${this.config.maxMentionsPerComment})`,
      );
    }

    // Validate parent exists if specified
    if (dto.parentId) {
      const parent = this.comments.get(dto.parentId);
      if (!parent) {
        throw new NotFoundException("Parent comment not found");
      }
      if (parent.deletedAt) {
        throw new BadRequestException("Cannot reply to a deleted comment");
      }
      // Ensure parent is in the same entity
      if (
        parent.entityType !== dto.entityType ||
        parent.entityId !== dto.entityId
      ) {
        throw new BadRequestException(
          "Parent comment must be on the same entity",
        );
      }
    }

    const now = new Date();
    const comment: Comment = {
      id: randomUUID(),
      entityType: dto.entityType,
      entityId: dto.entityId,
      caseId: dto.caseId,
      organizationId,
      authorId,
      parentId: dto.parentId || null,
      content,
      mentions: [], // Will be populated when we resolve usernames to IDs
      reactions: [],
      isResolved: false,
      resolvedBy: null,
      resolvedAt: null,
      isEdited: false,
      editedAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    // Store comment
    this.comments.set(comment.id, comment);

    // Update entity index
    const entityKey = this.getEntityKey(dto.entityType, dto.entityId);
    if (!this.entityIndex.has(entityKey)) {
      this.entityIndex.set(entityKey, new Set());
    }
    this.entityIndex.get(entityKey)!.add(comment.id);

    // Update case index
    if (!this.caseIndex.has(dto.caseId)) {
      this.caseIndex.set(dto.caseId, new Set());
    }
    this.caseIndex.get(dto.caseId)!.add(comment.id);

    // Update thread index
    if (dto.parentId) {
      if (!this.threadIndex.has(dto.parentId)) {
        this.threadIndex.set(dto.parentId, new Set());
      }
      this.threadIndex.get(dto.parentId)!.add(comment.id);
    }

    // Emit event
    this.emitEvent({
      type: "created",
      comment,
      caseId: dto.caseId,
      actorId: authorId,
    });

    this.logger.debug(
      `Created comment ${comment.id} on ${dto.entityType}:${dto.entityId}`,
    );
    return comment;
  }

  /**
   * Update a comment
   */
  public async update(
    commentId: string,
    dto: UpdateCommentDto,
    userId: string,
  ): Promise<Comment> {
    const comment = this.comments.get(commentId);
    if (!comment) {
      throw new NotFoundException("Comment not found");
    }
    if (comment.deletedAt) {
      throw new BadRequestException("Cannot update a deleted comment");
    }
    if (comment.authorId !== userId) {
      throw new ForbiddenException("Only the author can edit this comment");
    }

    // Check edit time window
    const editDeadline = new Date(
      comment.createdAt.getTime() +
        this.config.allowEditAfterMinutes * 60 * 1000,
    );
    if (new Date() > editDeadline) {
      throw new ForbiddenException(
        `Comments can only be edited within ${this.config.allowEditAfterMinutes} minutes`,
      );
    }

    // Sanitize content
    const content = sanitizeCommentContent(dto.content);
    if (content.length === 0) {
      throw new BadRequestException("Comment content cannot be empty");
    }

    comment.content = content;
    comment.isEdited = true;
    comment.editedAt = new Date();
    comment.updatedAt = new Date();

    // Emit event
    this.emitEvent({
      type: "updated",
      comment,
      caseId: comment.caseId,
      actorId: userId,
    });

    this.logger.debug(`Updated comment ${commentId}`);
    return comment;
  }

  /**
   * Delete a comment (soft delete)
   */
  public async delete(
    commentId: string,
    userId: string,
    isAdmin: boolean = false,
  ): Promise<void> {
    const comment = this.comments.get(commentId);
    if (!comment) {
      throw new NotFoundException("Comment not found");
    }
    if (comment.deletedAt) {
      return; // Already deleted
    }

    // Check authorization
    if (comment.authorId !== userId && !isAdmin) {
      throw new ForbiddenException(
        "Only the author or admin can delete this comment",
      );
    }

    comment.deletedAt = new Date();
    comment.updatedAt = new Date();

    // Emit event
    this.emitEvent({
      type: "deleted",
      comment,
      caseId: comment.caseId,
      actorId: userId,
    });

    this.logger.debug(`Deleted comment ${commentId}`);
  }

  /**
   * Get a single comment by ID
   */
  public async getById(commentId: string): Promise<CommentWithThread | null> {
    const comment = this.comments.get(commentId);
    if (!comment || comment.deletedAt) {
      return null;
    }

    const replyCount = this.threadIndex.get(commentId)?.size || 0;
    return { ...comment, replyCount };
  }

  /**
   * Query comments with filters
   */
  public async query(
    dto: CommentQueryDto,
    organizationId: string,
  ): Promise<CommentListResponseDto> {
    let candidateIds: Set<string>;

    // Start with the most specific filter
    if (dto.entityType && dto.entityId) {
      const entityKey = this.getEntityKey(dto.entityType, dto.entityId);
      candidateIds = this.entityIndex.get(entityKey) || new Set();
    } else if (dto.caseId) {
      candidateIds = this.caseIndex.get(dto.caseId) || new Set();
    } else {
      // All comments for organization (expensive, avoid in production)
      candidateIds = new Set(this.comments.keys());
    }

    // Apply filters
    let comments: CommentWithThread[] = [];
    for (const id of candidateIds) {
      const comment = this.comments.get(id);
      if (!comment) continue;

      // Filter by organization
      if (comment.organizationId !== organizationId) continue;

      // Filter deleted unless included
      if (comment.deletedAt && !dto.includeDeleted) continue;

      // Filter by author
      if (dto.authorId && comment.authorId !== dto.authorId) continue;

      // Filter by parent (null for top-level)
      if (dto.parentId !== undefined) {
        if (dto.parentId === null && comment.parentId !== null) continue;
        if (dto.parentId !== null && comment.parentId !== dto.parentId)
          continue;
      }

      // Filter by resolved status
      if (dto.isResolved !== undefined && comment.isResolved !== dto.isResolved)
        continue;

      const replyCount = this.threadIndex.get(comment.id)?.size || 0;
      comments.push({ ...comment, replyCount });
    }

    // Sort
    const sortMultiplier = dto.sortOrder === "asc" ? 1 : -1;
    comments.sort((a, b) => {
      const aVal =
        dto.sortBy === "updatedAt"
          ? a.updatedAt.getTime()
          : a.createdAt.getTime();
      const bVal =
        dto.sortBy === "updatedAt"
          ? b.updatedAt.getTime()
          : b.createdAt.getTime();
      return (aVal - bVal) * sortMultiplier;
    });

    // Paginate
    const total = comments.length;
    const paginatedComments = comments.slice(
      dto.offset,
      dto.offset + dto.limit,
    );

    return {
      comments: paginatedComments,
      total,
      hasMore: dto.offset + dto.limit < total,
      limit: dto.limit,
      offset: dto.offset,
    };
  }

  /**
   * Get thread replies for a comment
   */
  public async getReplies(
    parentId: string,
    organizationId: string,
  ): Promise<CommentWithThread[]> {
    const replyIds = this.threadIndex.get(parentId) || new Set();
    const replies: CommentWithThread[] = [];

    for (const id of replyIds) {
      const comment = this.comments.get(id);
      if (
        !comment ||
        comment.deletedAt ||
        comment.organizationId !== organizationId
      )
        continue;

      const replyCount = this.threadIndex.get(id)?.size || 0;
      replies.push({ ...comment, replyCount });
    }

    // Sort by creation time
    replies.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return replies;
  }

  /**
   * Add a reaction to a comment
   */
  public async addReaction(
    commentId: string,
    reactionType: ReactionType,
    userId: string,
  ): Promise<Comment> {
    const comment = this.comments.get(commentId);
    if (!comment) {
      throw new NotFoundException("Comment not found");
    }
    if (comment.deletedAt) {
      throw new BadRequestException("Cannot react to a deleted comment");
    }

    // Check if user already has this reaction
    const existingIndex = comment.reactions.findIndex(
      (r) => r.userId === userId && r.type === reactionType,
    );
    if (existingIndex !== -1) {
      return comment; // Already has this reaction
    }

    // Check reaction limit
    if (comment.reactions.length >= this.config.maxReactionsPerComment) {
      throw new BadRequestException("Comment has reached maximum reactions");
    }

    const reaction: Reaction = {
      type: reactionType,
      userId,
      createdAt: new Date(),
    };

    comment.reactions.push(reaction);
    comment.updatedAt = new Date();

    // Emit event
    this.emitEvent({
      type: "reaction_added",
      comment,
      caseId: comment.caseId,
      actorId: userId,
    });

    return comment;
  }

  /**
   * Remove a reaction from a comment
   */
  public async removeReaction(
    commentId: string,
    reactionType: ReactionType,
    userId: string,
  ): Promise<Comment> {
    const comment = this.comments.get(commentId);
    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    const index = comment.reactions.findIndex(
      (r) => r.userId === userId && r.type === reactionType,
    );
    if (index === -1) {
      return comment; // Reaction not found, nothing to remove
    }

    comment.reactions.splice(index, 1);
    comment.updatedAt = new Date();

    // Emit event
    this.emitEvent({
      type: "reaction_removed",
      comment,
      caseId: comment.caseId,
      actorId: userId,
    });

    return comment;
  }

  /**
   * Resolve or unresolve a comment thread
   */
  public async setResolved(
    commentId: string,
    resolved: boolean,
    userId: string,
  ): Promise<Comment> {
    const comment = this.comments.get(commentId);
    if (!comment) {
      throw new NotFoundException("Comment not found");
    }
    if (comment.deletedAt) {
      throw new BadRequestException("Cannot resolve a deleted comment");
    }
    if (comment.parentId) {
      throw new BadRequestException("Only top-level comments can be resolved");
    }

    comment.isResolved = resolved;
    comment.resolvedBy = resolved ? userId : null;
    comment.resolvedAt = resolved ? new Date() : null;
    comment.updatedAt = new Date();

    // Emit event
    this.emitEvent({
      type: "resolved",
      comment,
      caseId: comment.caseId,
      actorId: userId,
    });

    this.logger.debug(
      `Comment ${commentId} ${resolved ? "resolved" : "reopened"}`,
    );
    return comment;
  }

  /**
   * Get comment counts for an entity
   */
  public async getCommentCount(
    entityType: CommentableEntityType,
    entityId: string,
    organizationId: string,
  ): Promise<{ total: number; unresolved: number }> {
    const entityKey = this.getEntityKey(entityType, entityId);
    const commentIds = this.entityIndex.get(entityKey) || new Set();

    let total = 0;
    let unresolved = 0;

    for (const id of commentIds) {
      const comment = this.comments.get(id);
      if (
        !comment ||
        comment.deletedAt ||
        comment.organizationId !== organizationId
      )
        continue;
      if (comment.parentId) continue; // Only count top-level comments

      total++;
      if (!comment.isResolved) unresolved++;
    }

    return { total, unresolved };
  }

  /**
   * Add event listener
   */
  public onCommentEvent(listener: (event: CommentEvent) => void): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  /**
   * Emit comment event
   */
  private emitEvent(event: CommentEvent): void {
    for (const listener of this.eventListeners) {
      try {
        listener(event);
      } catch (error) {
        this.logger.error("Error in comment event listener", error);
      }
    }
  }

  /**
   * Get service statistics
   */
  public getStats(): {
    totalComments: number;
    totalEntities: number;
    totalCases: number;
    totalThreads: number;
  } {
    let activeComments = 0;
    for (const comment of this.comments.values()) {
      if (!comment.deletedAt) activeComments++;
    }

    return {
      totalComments: activeComments,
      totalEntities: this.entityIndex.size,
      totalCases: this.caseIndex.size,
      totalThreads: this.threadIndex.size,
    };
  }
}
