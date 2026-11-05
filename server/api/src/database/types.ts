// 1. Define a plain JavaScript object and freeze it with 'as const'
export const ConsentStatus = {
  Granted: 1,
  Revoked: 0,
} as const; // 'as const' makes all properties readonly literal types

// 2. Extract the type of the values (1 | 2 | 3)
export type ConsentStatus = (typeof ConsentStatus)[keyof typeof ConsentStatus];

type ConsentStatusKey = keyof typeof ConsentStatus;

const ConsentStatusInversed = Object.fromEntries(
  (Object.keys(ConsentStatus) as ConsentStatusKey[]).map((key) => [
    ConsentStatus[key],
    key,
  ]),
) as Record<ConsentStatus, ConsentStatusKey>;
export function format(status: ConsentStatus): string {
  return ConsentStatusInversed[status];
}
