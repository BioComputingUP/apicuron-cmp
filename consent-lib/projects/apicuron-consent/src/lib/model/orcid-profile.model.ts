const orcid_main_url = 'https://orcid.org/';
export interface Deserializable<I> {
  deserialize(input: I): this;
}

/** An ORCID expanded-search result (also built from a single ORCID record). */
export interface OrcidSearchResult {
  'orcid-id': string;
  'given-names'?: string | null;
  'family-names'?: string | null;
  'credit-name'?: string | null;
  'institution-name'?: string[] | null;
}
export class OrcidProfile implements Deserializable<OrcidSearchResult> {
  orcid_id!: string;
  given_names!: string;
  family_name!: string;
  credit_name?: string;
  displayedName!: string;
  institution_name?: string[];
  profileUrl!: string;

  deserialize(input: OrcidSearchResult): this {
    if (!input['orcid-id'] || typeof input['orcid-id'] != 'string') {
      throw new Error(
        `Invalid 'orcid-id' when trying to instantiate OrcidProfile from ${JSON.stringify(input)}`
      );
    }
    if (input['institution-name'] && Array.isArray(input['institution-name'])) {
      this.institution_name = input['institution-name'];
    }

    this.orcid_id = input['orcid-id'];
    this.given_names = input['given-names'] ?? '';
    this.family_name = input['family-names'] ?? '';
    this.credit_name = input['credit-name'] ?? undefined;

    this.displayedName = this.credit_name ?? `${this.given_names} ${this.family_name}`;

    this.profileUrl = `${orcid_main_url}${this.orcid_id}`;

    return this;
  }
}
