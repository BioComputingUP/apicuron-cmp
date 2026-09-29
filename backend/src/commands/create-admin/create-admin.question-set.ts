import { Logger } from '@nestjs/common';
import { Question, QuestionSet, ValidateFor } from 'nest-commander';
import { writeFileSync } from 'node:fs';

@QuestionSet({ name: 'create-admin-question-set' })
export class CreateAdminQuestionSet {
  logger = new Logger(CreateAdminQuestionSet.name);
  @Question({
    message: 'Enter the Username',
    name: 'username',
    type: 'input',
  })
  parseUsername(val: string) {
    return val;
  }

  @Question({
    message: 'Enter the Password',
    name: 'password',
    type: 'password',
  })
  parsePassword(val: string) {
    return val;
  }

  @Question({
    message: 'Enter the Password confirmation',
    name: 'passwordConfirmation',
    type: 'password',
  })
  parsePasswordConfirmation(val: string) {
    return val;
  }
}
