import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { OrcidUser } from './orcid-user.entity';
import { Clause } from './clause.entity';
import { ConsentStatus } from 'src/database/types';

@Entity()
export class ConsentDecision {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => OrcidUser, (orcidUser) => orcidUser.clauses)
  user: OrcidUser;

  @ManyToOne(() => Clause, (orcidUser) => orcidUser.users)
  clauses: Clause;

  @Column({
    type: 'integer',
  })
  status: ConsentStatus;

  @Column({
    type: 'bigint',
  })
  revision: bigint;

  @Column({
    type: 'bigint',
  })
  timestamp: bigint;
}
