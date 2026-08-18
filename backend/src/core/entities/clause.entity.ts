import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ConsentDecision } from './clause-to-orcid-user.entity';

@Entity()
export class Clause {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'string',
    primary: true,
  })
  identifier: string;

  @Column({
    type: 'string',
  })
  name: string;

  @Column({
    type: 'string',
  })
  description: string;

  @Column({
    type: 'boolean',
  })
  is_deleted: boolean;

  @Column({
    type: 'int64',
  })
  version: number;

  @Column({
    type: 'int64',
  })
  updatedOn: number;

  @OneToMany(() => ConsentDecision, clauseToOrcidUser => clauseToOrcidUser.user)
  public users: ConsentDecision[];
}
