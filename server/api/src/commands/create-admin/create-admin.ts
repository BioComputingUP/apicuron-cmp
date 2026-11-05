import { ConflictException, ConsoleLogger, Inject } from '@nestjs/common';
import { Command, CommandRunner, InquirerService } from 'nest-commander';
import { AdminAuthService } from 'src/admin-auth/admin-auth.service';

type CreateAdminAnswers = {
  username: string;
  password: string;
  passwordConfirmation: string;
};

export const MIN_USERNAME_LENGTH = 4;
export const MIN_PASSWORD_LENGTH = 6;

/**
 * Interactive command to create an administrator account.
 * Works for the very first admin and for additional admins.
 *
 *   npm run create-admin
 */
@Command({ name: 'create-admin', description: 'Create an admin account' })
export class CreateAdminCommand extends CommandRunner {
  constructor(
    private readonly adminAuth: AdminAuthService,
    @Inject(InquirerService) private readonly inquirer: InquirerService,
  ) {
    super();
  }
  logger = new ConsoleLogger(CreateAdminCommand.name);

  async run(): Promise<void> {
    this.logger.log('Creating an admin account');

    for (;;) {
      const answers = await this.inquirer.ask<CreateAdminAnswers>(
        'create-admin-question-set',
        undefined,
      );

      const problem = validateAnswers(answers);
      if (problem) {
        this.logger.error(`${problem} Please try again.`);
        continue;
      }

      try {
        const admin = await this.adminAuth.createAdmin(
          answers.username.trim(),
          answers.password,
        );
        this.logger.log(`Admin '${admin.username}' created (id ${admin.id}).`);
        return;
      } catch (error: unknown) {
        if (error instanceof ConflictException) {
          this.logger.error(`${error.message}. Choose another username.`);
          continue;
        }
        throw error;
      }
    }
  }
}

export function validateAnswers(answers: CreateAdminAnswers): string | null {
  if (
    !answers.username ||
    answers.username.trim().length < MIN_USERNAME_LENGTH
  ) {
    return `The username must be at least ${MIN_USERNAME_LENGTH} characters.`;
  }
  if (!answers.password || answers.password.length < MIN_PASSWORD_LENGTH) {
    return `The password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (answers.password !== answers.passwordConfirmation) {
    return 'The passwords do not match.';
  }
  return null;
}
