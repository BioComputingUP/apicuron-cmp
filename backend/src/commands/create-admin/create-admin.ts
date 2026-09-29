import { ConflictException, ConsoleLogger, Inject } from '@nestjs/common';
import {
  Command,
  CommandRunner,
  InquirerService,
  Question,
} from 'nest-commander';
import { AdminAuthService } from 'src/admin-auth/admin-auth.service';

@Command({ name: 'create-admin', description: 'Create an Admin Account' })
export class CreateAdminCommand extends CommandRunner {
  constructor(
    private readonly adminAuth: AdminAuthService,
    @Inject(InquirerService) private readonly inquirer: InquirerService,
  ) {
    super();
  }
  logger = new ConsoleLogger(CreateAdminCommand.name);

  async run(
    passedParams: string[],
    options?: Record<string, any>,
  ): Promise<void> {
    this.logger.log(`Creating Admin Account`);

    let valid = false;

    while (!valid) {
      const answer = await this.inquirer.ask<{
        username: string;
        password: string;
        passwordConfirmation: string;
      }>('create-admin-question-set', undefined);

      if (answer.password == answer.passwordConfirmation) {
        valid = true;
      }

      try {
        await this.adminAuth.setup(answer.username, answer.password);
      } catch (error: unknown) {
        if (error instanceof ConflictException) {
          this.logger.error(error.message);
        }
      }
    }
  }
}
