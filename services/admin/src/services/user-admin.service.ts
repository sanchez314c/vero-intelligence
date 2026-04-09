/**
 * @file user-admin.service.ts
 * @description Service for user administration operations
 * @module @vero/admin/services
 */

import {
  Injectable,
  OnModuleInit,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common.js";
import Database from "better-sqlite3.js";
import * as bcrypt from "bcrypt.js";
import { randomUUID, randomBytes } from "crypto.js";
import type { CreateUserDto, UserRole } from "../dto/create-user.dto.js";
import type {
  UpdateUserDto,
  ForcePasswordResetDto,
  BulkUserActionDto,
} from "../dto/update-user.dto.js";
import { AuditLogService } from "./audit-log.service.js.js";
import { AuditAction, ResourceType } from "../entities/audit-log.entity.js";

/**
 * Password hashing configuration
 */
const BCRYPT_SALT_ROUNDS = 12;

/**
 * Database path configuration
 */
const DB_PATH = process.env["USER_DB_PATH"] || "./data/users.db";

/**
 * User table schema for SQLite
 */
const USER_TABLE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'analyst',
    organization_id TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    email_verified INTEGER NOT NULL DEFAULT 0,
    mfa_enabled INTEGER NOT NULL DEFAULT 0,
    force_password_change INTEGER NOT NULL DEFAULT 0,
    last_login_at TEXT,
    password_changed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),

    CONSTRAINT chk_role CHECK (role IN ('admin', 'manager', 'analyst', 'viewer')),
    CONSTRAINT chk_email CHECK (email LIKE '%@%.%')
  );

  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users(organization_id);
  CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
  CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
`;

/**
 * User row interface for database operations
 */
interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: string;
  organization_id: string;
  is_active: number;
  email_verified: number;
  mfa_enabled: number;
  force_password_change: number;
  last_login_at: string | null;
  password_changed_at: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * User response interface (without password hash)
 */
export interface UserAdminResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  organizationId: string;
  isActive: boolean;
  emailVerified: boolean;
  mfaEnabled: boolean;
  forcePasswordChange: boolean;
  lastLoginAt: Date | null;
  passwordChangedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Paginated user list response
 */
export interface PaginatedUserResponse {
  data: UserAdminResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

/**
 * User query parameters
 */
export interface UserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  organizationId?: string;
  isActive?: boolean;
  sortBy?: "email" | "firstName" | "lastName" | "createdAt" | "lastLoginAt";
  sortOrder?: "asc" | "desc";
}

/**
 * Converts database row to UserAdminResponse
 */
function rowToUserResponse(row: UserRow): UserAdminResponse {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role as UserRole,
    organizationId: row.organization_id,
    isActive: row.is_active === 1,
    emailVerified: row.email_verified === 1,
    mfaEnabled: row.mfa_enabled === 1,
    forcePasswordChange: row.force_password_change === 1,
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at) : null,
    passwordChangedAt: row.password_changed_at
      ? new Date(row.password_changed_at)
      : null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

/**
 * UserAdminService handles all user administration operations
 * - Create/update/delete users
 * - Assign roles and manage permissions
 * - Force password resets
 * - Enable/disable accounts
 */
@Injectable()
export class UserAdminService implements OnModuleInit {
  private readonly logger = new Logger(UserAdminService.name);
  private db: Database.Database | null = null;

  constructor(private readonly auditLogService: AuditLogService) {}

  /**
   * Initialize database on module startup
   */
  async onModuleInit(): Promise<void> {
    await this.initializeDatabase();
  }

  /**
   * Initializes the SQLite database and creates tables
   */
  private async initializeDatabase(): Promise<void> {
    try {
      const dbDir = DB_PATH.substring(0, DB_PATH.lastIndexOf("/"));
      if (dbDir && typeof process !== "undefined") {
        const { mkdirSync, existsSync } = await import("fs");
        if (!existsSync(dbDir)) {
          mkdirSync(dbDir, { recursive: true });
        }
      }

      this.db = new Database(DB_PATH);
      this.db.pragma("journal_mode = WAL");
      this.db.pragma("foreign_keys = ON");
      this.db.exec(USER_TABLE_SCHEMA);
      this.logger.log("User database initialized successfully");
    } catch (error) {
      this.logger.error("Failed to initialize user database:", error);
      throw error;
    }
  }

  /**
   * Ensures database is initialized
   */
  private ensureDb(): Database.Database {
    if (!this.db) {
      throw new Error("User database not initialized");
    }
    return this.db;
  }

  /**
   * Creates a new user
   * @param dto - User creation data
   * @param actorId - ID of admin performing the action
   * @param actorEmail - Email of admin performing the action
   * @param ipAddress - IP address of the request
   * @param userAgent - User agent of the request
   * @returns Created user response
   */
  async createUser(
    dto: CreateUserDto,
    actorId: string,
    actorEmail: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<UserAdminResponse> {
    const db = this.ensureDb();

    // Check for existing email
    const existing = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(dto.email);
    if (existing) {
      throw new ConflictException("Email is already registered");
    }

    const id = randomUUID();
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, organization_id,
        is_active, email_verified, force_password_change, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      dto.email,
      passwordHash,
      dto.firstName,
      dto.lastName,
      dto.role,
      dto.organizationId,
      dto.isActive ? 1 : 0,
      dto.emailVerified ? 1 : 0,
      dto.forcePasswordChange ? 1 : 0,
      now,
      now,
    );

    const user = this.getById(id);
    if (!user) {
      throw new Error("Failed to create user");
    }

    // Log the action
    await this.auditLogService.logUserAction(
      actorId,
      actorEmail,
      AuditAction.CREATE_USER,
      id,
      ipAddress,
      userAgent,
      undefined,
      {
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: dto.role,
        organizationId: dto.organizationId,
      },
      dto.organizationId,
    );

    this.logger.log(`User created: ${dto.email} by ${actorEmail}`);
    return user;
  }

  /**
   * Updates an existing user
   * @param id - User ID
   * @param dto - Update data
   * @param actorId - ID of admin performing the action
   * @param actorEmail - Email of admin performing the action
   * @param ipAddress - IP address of the request
   * @param userAgent - User agent of the request
   * @returns Updated user response
   */
  async updateUser(
    id: string,
    dto: UpdateUserDto,
    actorId: string,
    actorEmail: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<UserAdminResponse> {
    const db = this.ensureDb();

    const existingUser = this.getById(id);
    if (!existingUser) {
      throw new NotFoundException("User not found");
    }

    // Check email uniqueness if changing
    if (dto.email && dto.email !== existingUser.email) {
      const emailExists = db
        .prepare("SELECT id FROM users WHERE email = ? AND id != ?")
        .get(dto.email, id);
      if (emailExists) {
        throw new ConflictException("Email is already in use");
      }
    }

    // Build update query dynamically
    const updates: string[] = [];
    const params: (string | number)[] = [];

    if (dto.email !== undefined) {
      updates.push("email = ?");
      params.push(dto.email);
    }
    if (dto.firstName !== undefined) {
      updates.push("first_name = ?");
      params.push(dto.firstName);
    }
    if (dto.lastName !== undefined) {
      updates.push("last_name = ?");
      params.push(dto.lastName);
    }
    if (dto.role !== undefined) {
      updates.push("role = ?");
      params.push(dto.role);
    }
    if (dto.organizationId !== undefined) {
      updates.push("organization_id = ?");
      params.push(dto.organizationId);
    }
    if (dto.isActive !== undefined) {
      updates.push("is_active = ?");
      params.push(dto.isActive ? 1 : 0);
    }
    if (dto.emailVerified !== undefined) {
      updates.push("email_verified = ?");
      params.push(dto.emailVerified ? 1 : 0);
    }
    if (dto.mfaEnabled !== undefined) {
      updates.push("mfa_enabled = ?");
      params.push(dto.mfaEnabled ? 1 : 0);
    }

    updates.push("updated_at = ?");
    params.push(new Date().toISOString());
    params.push(id);

    const stmt = db.prepare(
      `UPDATE users SET ${updates.join(", ")} WHERE id = ?`,
    );
    stmt.run(...params);

    const updatedUser = this.getById(id);
    if (!updatedUser) {
      throw new Error("Failed to update user");
    }

    // Log the action
    await this.auditLogService.logUserAction(
      actorId,
      actorEmail,
      AuditAction.UPDATE_USER,
      id,
      ipAddress,
      userAgent,
      {
        email: existingUser.email,
        firstName: existingUser.firstName,
        lastName: existingUser.lastName,
        role: existingUser.role,
        isActive: existingUser.isActive,
      },
      dto,
      existingUser.organizationId,
    );

    this.logger.log(`User updated: ${id} by ${actorEmail}`);
    return updatedUser;
  }

  /**
   * Disables a user account (soft delete)
   * @param id - User ID
   * @param actorId - ID of admin performing the action
   * @param actorEmail - Email of admin performing the action
   * @param ipAddress - IP address of the request
   * @param userAgent - User agent of the request
   */
  async disableUser(
    id: string,
    actorId: string,
    actorEmail: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<void> {
    const db = this.ensureDb();

    const existingUser = this.getById(id);
    if (!existingUser) {
      throw new NotFoundException("User not found");
    }

    if (!existingUser.isActive) {
      throw new BadRequestException("User is already disabled");
    }

    const stmt = db.prepare(
      "UPDATE users SET is_active = 0, updated_at = ? WHERE id = ?",
    );
    stmt.run(new Date().toISOString(), id);

    await this.auditLogService.logUserAction(
      actorId,
      actorEmail,
      AuditAction.DISABLE_USER,
      id,
      ipAddress,
      userAgent,
      { isActive: true },
      { isActive: false },
      existingUser.organizationId,
    );

    this.logger.log(`User disabled: ${id} by ${actorEmail}`);
  }

  /**
   * Enables a user account
   * @param id - User ID
   * @param actorId - ID of admin performing the action
   * @param actorEmail - Email of admin performing the action
   * @param ipAddress - IP address of the request
   * @param userAgent - User agent of the request
   */
  async enableUser(
    id: string,
    actorId: string,
    actorEmail: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<void> {
    const db = this.ensureDb();

    const existingUser = this.getById(id);
    if (!existingUser) {
      throw new NotFoundException("User not found");
    }

    if (existingUser.isActive) {
      throw new BadRequestException("User is already enabled");
    }

    const stmt = db.prepare(
      "UPDATE users SET is_active = 1, updated_at = ? WHERE id = ?",
    );
    stmt.run(new Date().toISOString(), id);

    await this.auditLogService.logUserAction(
      actorId,
      actorEmail,
      AuditAction.ENABLE_USER,
      id,
      ipAddress,
      userAgent,
      { isActive: false },
      { isActive: true },
      existingUser.organizationId,
    );

    this.logger.log(`User enabled: ${id} by ${actorEmail}`);
  }

  /**
   * Forces a password reset for a user
   * @param dto - Password reset data
   * @param actorId - ID of admin performing the action
   * @param actorEmail - Email of admin performing the action
   * @param ipAddress - IP address of the request
   * @param userAgent - User agent of the request
   * @returns Temporary password if generated
   */
  async forcePasswordReset(
    dto: ForcePasswordResetDto,
    actorId: string,
    actorEmail: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<{ temporaryPassword?: string }> {
    const db = this.ensureDb();

    const existingUser = this.getById(dto.userId);
    if (!existingUser) {
      throw new NotFoundException("User not found");
    }

    let password: string;
    if (dto.generateTemporary) {
      password = this.generateTemporaryPassword();
    } else if (dto.newPassword) {
      password = dto.newPassword;
    } else {
      throw new BadRequestException(
        "Either newPassword or generateTemporary must be specified",
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      UPDATE users SET
        password_hash = ?,
        force_password_change = 1,
        password_changed_at = ?,
        updated_at = ?
      WHERE id = ?
    `);
    stmt.run(passwordHash, now, now, dto.userId);

    await this.auditLogService.logUserAction(
      actorId,
      actorEmail,
      AuditAction.FORCE_PASSWORD_RESET,
      dto.userId,
      ipAddress,
      userAgent,
      undefined,
      { forcePasswordChange: true, passwordReset: true },
      existingUser.organizationId,
    );

    this.logger.log(
      `Password reset forced for user: ${dto.userId} by ${actorEmail}`,
    );

    return dto.generateTemporary ? { temporaryPassword: password } : {};
  }

  /**
   * Assigns a role to a user
   * @param userId - User ID
   * @param role - New role
   * @param actorId - ID of admin performing the action
   * @param actorEmail - Email of admin performing the action
   * @param ipAddress - IP address of the request
   * @param userAgent - User agent of the request
   */
  async assignRole(
    userId: string,
    role: UserRole,
    actorId: string,
    actorEmail: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<UserAdminResponse> {
    const db = this.ensureDb();

    const existingUser = this.getById(userId);
    if (!existingUser) {
      throw new NotFoundException("User not found");
    }

    const stmt = db.prepare(
      "UPDATE users SET role = ?, updated_at = ? WHERE id = ?",
    );
    stmt.run(role, new Date().toISOString(), userId);

    const updatedUser = this.getById(userId);
    if (!updatedUser) {
      throw new Error("Failed to update user role");
    }

    await this.auditLogService.logUserAction(
      actorId,
      actorEmail,
      AuditAction.ASSIGN_ROLE,
      userId,
      ipAddress,
      userAgent,
      { role: existingUser.role },
      { role },
      existingUser.organizationId,
    );

    this.logger.log(
      `Role assigned: ${role} to user ${userId} by ${actorEmail}`,
    );
    return updatedUser;
  }

  /**
   * Gets a user by ID
   * @param id - User ID
   * @returns User response or null
   */
  getById(id: string): UserAdminResponse | null {
    const db = this.ensureDb();
    const stmt = db.prepare("SELECT * FROM users WHERE id = ?");
    const row = stmt.get(id) as UserRow | undefined;
    return row ? rowToUserResponse(row) : null;
  }

  /**
   * Gets a user by email
   * @param email - User email
   * @returns User response or null
   */
  getByEmail(email: string): UserAdminResponse | null {
    const db = this.ensureDb();
    const stmt = db.prepare("SELECT * FROM users WHERE email = ?");
    const row = stmt.get(email.toLowerCase()) as UserRow | undefined;
    return row ? rowToUserResponse(row) : null;
  }

  /**
   * Lists users with pagination and filtering
   * @param params - Query parameters
   * @returns Paginated user response
   */
  listUsers(params: UserQueryParams = {}): PaginatedUserResponse {
    const db = this.ensureDb();

    const page = params.page ?? 1;
    const limit = params.limit ?? 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const queryParams: (string | number)[] = [];

    if (params.search) {
      conditions.push(
        "(email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)",
      );
      const searchPattern = `%${params.search}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern);
    }
    if (params.role) {
      conditions.push("role = ?");
      queryParams.push(params.role);
    }
    if (params.organizationId) {
      conditions.push("organization_id = ?");
      queryParams.push(params.organizationId);
    }
    if (params.isActive !== undefined) {
      conditions.push("is_active = ?");
      queryParams.push(params.isActive ? 1 : 0);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const columnMap: Record<string, string> = {
      email: "email",
      firstName: "first_name",
      lastName: "last_name",
      createdAt: "created_at",
      lastLoginAt: "last_login_at",
    };
    const sortColumn = columnMap[params.sortBy ?? "createdAt"] ?? "created_at";
    const sortOrder = (params.sortOrder ?? "desc").toUpperCase();

    // Get total count
    const countStmt = db.prepare(
      `SELECT COUNT(*) as count FROM users ${whereClause}`,
    );
    const countResult = countStmt.get(...queryParams) as { count: number };
    const total = countResult.count;

    const totalPages = Math.ceil(total / limit);

    // Get paginated data
    const dataStmt = db.prepare(`
      SELECT * FROM users
      ${whereClause}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?
    `);

    const rows = dataStmt.all(...queryParams, limit, offset) as UserRow[];
    const data = rows.map(rowToUserResponse);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Performs bulk actions on multiple users
   * @param dto - Bulk action data
   * @param actorId - ID of admin performing the action
   * @param actorEmail - Email of admin performing the action
   * @param ipAddress - IP address of the request
   * @param userAgent - User agent of the request
   * @returns Results of the bulk operation
   */
  async bulkAction(
    dto: BulkUserActionDto,
    actorId: string,
    actorEmail: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<{
    success: number;
    failed: number;
    errors: Array<{ userId: string; error: string }>;
  }> {
    const results = {
      success: 0,
      failed: 0,
      errors: [] as Array<{ userId: string; error: string }>,
    };

    for (const userId of dto.userIds) {
      try {
        switch (dto.action) {
          case "enable":
            await this.enableUser(
              userId,
              actorId,
              actorEmail,
              ipAddress,
              userAgent,
            );
            break;
          case "disable":
            await this.disableUser(
              userId,
              actorId,
              actorEmail,
              ipAddress,
              userAgent,
            );
            break;
          case "delete":
            await this.disableUser(
              userId,
              actorId,
              actorEmail,
              ipAddress,
              userAgent,
            );
            break;
          case "assignRole":
            if (dto.role) {
              await this.assignRole(
                userId,
                dto.role,
                actorId,
                actorEmail,
                ipAddress,
                userAgent,
              );
            }
            break;
        }
        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          userId,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return results;
  }

  /**
   * Generates a temporary password
   * @returns Secure temporary password
   */
  private generateTemporaryPassword(): string {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    const bytes = randomBytes(16);
    let password = "";
    for (let i = 0; i < 16; i++) {
      const byte = bytes[i];
      if (byte !== undefined) {
        password += chars[byte % chars.length];
      }
    }
    return password;
  }

  /**
   * Closes the database connection
   */
  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
