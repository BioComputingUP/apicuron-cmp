import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ConsentDecision } from './clause-to-orcid-user.entity';

@Entity()
export class OrcidUser {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    primary: true,
    type: 'string',
  })
  orcid_id: string;

  @OneToMany(
    () => ConsentDecision,
    (clauseToOrcidUser) => clauseToOrcidUser.clauses,
  )
  clauses: ConsentDecision[];
}
