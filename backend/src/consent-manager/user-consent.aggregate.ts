import { EventSourcedAggregateRoot } from '@biocomputingup/nestjs-kurrent';
import {
  OrcidPermissionGranted,
  OrcidPermissionGrantedType,
  Permission,
} from './events';

export class UserConsentAggregate extends EventSourcedAggregateRoot {
  static readonly baseStream = 'usersconsent';

  static getStream(orcidId: string): string {
    return `${this.baseStream}-${orcidId}`;
  }

  orcidId = '';
  grantedPermissions: Permission[] = [];
  lastUpdated?: Date;

  onOrcidConsentGrantedV1(event: { data: OrcidPermissionGranted }) {
    this.orcidId = event.data.orcidId;
    if (!this.hasConsent(event.data.permission)) {
      this.grantedPermissions.push(event.data.permission);
    }
    this.lastUpdated = new Date(event.data.timestamp);
  }

  grantConsent(
    orcidId: string,
    permission: Permission,
    timestamp: Date = new Date(),
  ) {
    if (this.hasConsent(permission)) {
      return;
    }
    this.applyEvent({
      type: OrcidPermissionGrantedType,
      data: {
        orcidId,
        permission,
        timestamp,
      },
    });
  }

  hasConsent(permission: Permission): boolean {
    return this.grantedPermissions.some(
      (perm) => perm.identifier === permission.identifier,
    );
  }

  getPermissions(): Permission[] {
    return [...this.grantedPermissions];
  }
}
